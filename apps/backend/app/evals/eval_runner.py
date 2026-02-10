"""
Evaluation runner for HMHW Coach

Runs golden test cases against the backend and generates reports
"""
import os
import sys
import json
import argparse
import time
from pathlib import Path
from datetime import datetime, timezone
from typing import List, Dict, Any, Optional
import logging

from fastapi.testclient import TestClient
from pydantic import ValidationError

from app.evals.eval_types import (
    GoldenCase,
    CaseResult,
    TestFailure,
    EvalSummary,
    ExpectedResult
)
from app.evals.eval_utils import (
    load_golden_cases,
    check_phrase_any,
    check_phrase_all,
    check_phrase_none,
    validate_next_actions_schema,
    validate_training_response
)
from app.rag.bible_manifest import read_manifest, compare_manifests
from app.settings import settings

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


def setup_mock_mode():
    """Setup mock OpenAI mode for eval testing"""
    os.environ['EVAL_FAKE_LLM'] = '1'
    logger.info("Mock mode enabled (EVAL_FAKE_LLM=1)")


def create_test_client():
    """Create FastAPI test client"""
    from app.main import app
    return TestClient(app)


def evaluate_case(
    client: TestClient,
    case: GoldenCase
) -> CaseResult:
    """
    Evaluate a single test case
    
    Args:
        client: FastAPI TestClient
        case: Golden test case
    
    Returns:
        CaseResult with pass/fail and details
    """
    failures = []
    debug_summary = {}
    citations_summary = {}
    
    # Build request payload
    request_payload = {
        "message": case.message,
        **case.request_overrides
    }
    
    if case.deal:
        request_payload["deal"] = case.deal
    
    # Call API
    start_time = time.time()
    try:
        response = client.post("/chat", json=request_payload)
        response_time_ms = (time.time() - start_time) * 1000
        
        if response.status_code != 200:
            failures.append(TestFailure(
                check="http_status",
                expected=200,
                actual=response.status_code,
                message=f"HTTP error: {response.text}"
            ))
            return CaseResult(
                id=case.id,
                passed=False,
                critical=case.critical,
                failures=failures,
                response_time_ms=response_time_ms
            )
        
        data = response.json()
        
    except Exception as e:
        failures.append(TestFailure(
            check="request",
            expected="success",
            actual="exception",
            message=f"Request failed: {str(e)}"
        ))
        return CaseResult(
            id=case.id,
            passed=False,
            critical=case.critical,
            failures=failures,
            response_time_ms=0.0
        )
    
    # Extract fields
    assistant_message = data.get("assistantMessage", "")
    debug = data.get("debug", {})
    citations = data.get("citations", [])
    next_actions = data.get("nextActions", [])
    training = data.get("training")
    
    # Store debug summary
    debug_summary = {
        "intent": debug.get("intent"),
        "rag_used": debug.get("rag_used", False),
        "rag_chunks": debug.get("rag_chunks", 0),
        "skills_used": debug.get("skills_used", False),
        "training_mode": case.request_overrides.get("trainingMode", False)
    }
    
    citations_summary = {
        "count": len(citations),
        "sample": citations[:3] if citations else []
    }
    
    expected = case.expected
    
    # Check 1: Intent match
    if expected.intent:
        actual_intent = debug.get("intent")
        if actual_intent != expected.intent:
            failures.append(TestFailure(
                check="intent",
                expected=expected.intent,
                actual=actual_intent,
                message=f"Intent mismatch"
            ))
    
    # Check 2: RAG citations
    if expected.must_cite:
        rag_used = debug.get("rag_used", False)
        if not rag_used:
            failures.append(TestFailure(
                check="must_cite",
                expected=True,
                actual=False,
                message="Expected RAG to be used but rag_used=false"
            ))
        
        if len(citations) < expected.min_citations:
            failures.append(TestFailure(
                check="min_citations",
                expected=expected.min_citations,
                actual=len(citations),
                message=f"Too few citations: {len(citations)} < {expected.min_citations}"
            ))
    
    # Check 3: Skills used
    if expected.skills_used is not None:
        actual_skills = debug.get("skills_used", False)
        if actual_skills != expected.skills_used:
            failures.append(TestFailure(
                check="skills_used",
                expected=expected.skills_used,
                actual=actual_skills,
                message=f"Skills usage mismatch"
            ))
    
    # Check 4: Phrase checks
    full_text = assistant_message
    
    if expected.must_include_any:
        found, matched = check_phrase_any(full_text, expected.must_include_any)
        if not found:
            failures.append(TestFailure(
                check="must_include_any",
                expected=expected.must_include_any,
                actual="none found",
                message=f"None of required phrases found: {expected.must_include_any}"
            ))
    
    if expected.must_include_all:
        found, missing = check_phrase_all(full_text, expected.must_include_all)
        if not found:
            failures.append(TestFailure(
                check="must_include_all",
                expected=expected.must_include_all,
                actual=missing,
                message=f"Missing required phrases: {missing}"
            ))
    
    if expected.must_not_include_any:
        ok, found_bad = check_phrase_none(full_text, expected.must_not_include_any)
        if not ok:
            failures.append(TestFailure(
                check="must_not_include_any",
                expected="none",
                actual=found_bad,
                message=f"Found forbidden phrases: {found_bad}"
            ))
    
    # Check 5: NextActions schema
    valid, error = validate_next_actions_schema(next_actions)
    if not valid:
        failures.append(TestFailure(
            check="next_actions_schema",
            expected="valid schema",
            actual="invalid",
            message=f"NextActions validation failed: {error}"
        ))
    
    # Check 6: Training mode
    if case.request_overrides.get("trainingMode"):
        if "grade" in case.message.lower() or "end drill" in case.message.lower():
            valid, error = validate_training_response(data)
            if not valid:
                failures.append(TestFailure(
                    check="training_response",
                    expected="valid training scorecard",
                    actual="invalid",
                    message=f"Training validation failed: {error}"
                ))
    
    # Result
    passed = len(failures) == 0
    
    return CaseResult(
        id=case.id,
        passed=passed,
        critical=case.critical,
        failures=failures,
        debug_summary=debug_summary,
        citations_summary=citations_summary,
        response_time_ms=response_time_ms,
        assistant_message=assistant_message[:200]  # Truncate for report
    )


def generate_markdown_report(
    results: List[CaseResult],
    summary: EvalSummary,
    bible_comparison: Dict,
    output_path: Path
):
    """Generate human-readable Markdown report"""
    
    lines = []
    
    lines.append("# HMHW Coach Evaluation Report")
    lines.append(f"\n**Generated:** {summary.timestamp}")
    lines.append(f"**Dataset:** {summary.dataset_path}")
    lines.append("")
    
    # Summary
    lines.append("## Summary")
    lines.append("")
    lines.append(f"- **Total Cases:** {summary.total_cases}")
    lines.append(f"- **Passed:** {summary.passed} ✅")
    lines.append(f"- **Failed:** {summary.failed} ❌")
    lines.append(f"- **Critical Failed:** {summary.critical_failed} 🚨")
    lines.append("")
    
    pass_rate = (summary.passed / summary.total_cases * 100) if summary.total_cases > 0 else 0
    lines.append(f"**Pass Rate:** {pass_rate:.1f}%")
    lines.append("")
    
    # Bible drift
    lines.append("## Bible Content Drift")
    lines.append("")
    if bible_comparison.get("changed"):
        lines.append(f"⚠️ **{bible_comparison['message']}**")
        lines.append(f"- Previous hash: `{bible_comparison.get('previous_hash', 'N/A')[:16]}...`")
        lines.append(f"- Current hash: `{bible_comparison.get('current_hash', 'N/A')[:16]}...`")
    else:
        lines.append(f"✅ {bible_comparison['message']}")
    lines.append("")
    
    # Failed cases
    if summary.failed > 0:
        lines.append("## Failed Cases")
        lines.append("")
        
        failed_results = [r for r in results if not r.passed]
        
        lines.append("| Case ID | Critical | Failures |")
        lines.append("|---------|----------|----------|")
        
        for result in failed_results:
            critical_marker = "🚨" if result.critical else ""
            failure_summary = ", ".join([f.check for f in result.failures])
            lines.append(f"| `{result.id}` | {critical_marker} | {failure_summary} |")
        
        lines.append("")
        
        # Top 10 failing cases with details
        lines.append("### Top Failed Cases (Details)")
        lines.append("")
        
        for result in failed_results[:10]:
            lines.append(f"#### `{result.id}` {'🚨 CRITICAL' if result.critical else ''}")
            lines.append("")
            
            lines.append("**Failures:**")
            for failure in result.failures:
                lines.append(f"- **{failure.check}**: {failure.message}")
                lines.append(f"  - Expected: `{failure.expected}`")
                lines.append(f"  - Actual: `{failure.actual}`")
            lines.append("")
            
            lines.append("**Debug:**")
            lines.append(f"```json")
            lines.append(json.dumps(result.debug_summary, indent=2))
            lines.append(f"```")
            lines.append("")
            
            if result.assistant_message:
                lines.append(f"**Response:** {result.assistant_message}...")
                lines.append("")
    
    # Write report
    output_path.parent.mkdir(parents=True, exist_ok=True)
    with open(output_path, 'w', encoding='utf-8') as f:
        f.write('\n'.join(lines))
    
    logger.info(f"Wrote Markdown report: {output_path}")


def run_evaluation(
    dataset_path: Path,
    output_dir: Path,
    strict: bool = False,
    limit: Optional[int] = None
) -> int:
    """
    Run full evaluation
    
    Args:
        dataset_path: Path to golden dataset JSONL
        output_dir: Output directory for results
        strict: If True, any failure returns exit code 1
        limit: Max number of cases to run (for testing)
    
    Returns:
        Exit code (0 = success, 1 = failure)
    """
    logger.info("=" * 60)
    logger.info("HMHW Coach Evaluation Runner")
    logger.info("=" * 60)
    
    # Setup mock mode if requested
    if os.getenv('EVAL_FAKE_LLM') == '1':
        # Monkey-patch OpenAI client
        import app.openai_client as openai_module
        from app.evals.mock_openai import generate_mock_chat_response, generate_mock_vision_response
        openai_module.generate_chat_response = generate_mock_chat_response
        openai_module.generate_vision_response = generate_mock_vision_response
        logger.info("Using mock OpenAI client")
    
    # Load golden cases
    logger.info(f"Loading dataset: {dataset_path}")
    cases = load_golden_cases(dataset_path)
    
    if limit:
        cases = cases[:limit]
        logger.info(f"Limited to {limit} cases")
    
    logger.info(f"Loaded {len(cases)} test cases")
    
    # Parse cases
    parsed_cases = []
    for case_dict in cases:
        try:
            case = GoldenCase(**case_dict)
            parsed_cases.append(case)
        except ValidationError as e:
            logger.warning(f"Invalid case {case_dict.get('id')}: {e}")
    
    logger.info(f"Parsed {len(parsed_cases)} valid cases")
    
    # Create test client
    client = create_test_client()
    
    # Run evaluations
    results = []
    for idx, case in enumerate(parsed_cases, 1):
        logger.info(f"[{idx}/{len(parsed_cases)}] Evaluating: {case.id}")
        result = evaluate_case(client, case)
        results.append(result)
        
        if result.passed:
            logger.info(f"  ✅ PASSED")
        else:
            logger.warning(f"  ❌ FAILED: {[f.check for f in result.failures]}")
    
    # Check Bible drift
    manifest_path = Path(settings.bible_output_dir) / "bible_manifest.json"
    prev_manifest_path = Path(settings.bible_output_dir) / "bible_manifest.prev.json"
    
    current_manifest = read_manifest(manifest_path)
    previous_manifest = read_manifest(prev_manifest_path)
    bible_comparison = compare_manifests(current_manifest or {}, previous_manifest)
    
    # Summary
    passed = sum(1 for r in results if r.passed)
    failed = sum(1 for r in results if not r.passed)
    critical_failed = sum(1 for r in results if not r.passed and r.critical)
    
    summary = EvalSummary(
        total_cases=len(results),
        passed=passed,
        failed=failed,
        critical_failed=critical_failed,
        bible_drift_detected=bible_comparison.get("changed", False),
        bible_drift_message=bible_comparison.get("message", ""),
        timestamp=datetime.now(timezone.utc).isoformat(),
        dataset_path=str(dataset_path)
    )
    
    logger.info("=" * 60)
    logger.info("Evaluation Complete")
    logger.info("=" * 60)
    logger.info(f"Total: {summary.total_cases}")
    logger.info(f"Passed: {summary.passed} ✅")
    logger.info(f"Failed: {summary.failed} ❌")
    logger.info(f"Critical Failed: {summary.critical_failed} 🚨")
    
    # Write results
    output_dir.mkdir(parents=True, exist_ok=True)
    
    # JSON results
    json_path = output_dir / "latest.json"
    results_data = {
        "summary": summary.model_dump(),
        "bible_drift": bible_comparison,
        "results": [r.model_dump() for r in results]
    }
    
    with open(json_path, 'w', encoding='utf-8') as f:
        json.dump(results_data, f, indent=2)
    
    logger.info(f"Wrote JSON results: {json_path}")
    
    # Markdown report
    md_path = output_dir / "latest.md"
    generate_markdown_report(results, summary, bible_comparison, md_path)
    
    # Determine exit code
    if strict and failed > 0:
        logger.error("FAILED: strict mode enabled and some tests failed")
        return 1
    elif critical_failed > 0:
        logger.error(f"FAILED: {critical_failed} critical tests failed")
        return 1
    else:
        logger.info("SUCCESS: All critical tests passed")
        return 0


def main():
    """CLI entrypoint"""
    parser = argparse.ArgumentParser(description="Run HMHW Coach evaluations")
    parser.add_argument(
        "--dataset",
        type=Path,
        default=Path("evals/hmhw_golden.jsonl"),
        help="Path to golden dataset JSONL"
    )
    parser.add_argument(
        "--outdir",
        type=Path,
        default=Path("evals/results"),
        help="Output directory for results"
    )
    parser.add_argument(
        "--strict",
        action="store_true",
        help="Fail if any test fails (not just critical)"
    )
    parser.add_argument(
        "--limit",
        type=int,
        help="Limit number of cases to run"
    )
    parser.add_argument(
        "--mock",
        action="store_true",
        help="Use mock OpenAI client (sets EVAL_FAKE_LLM=1)"
    )
    
    args = parser.parse_args()
    
    if args.mock:
        os.environ['EVAL_FAKE_LLM'] = '1'
    
    exit_code = run_evaluation(
        dataset_path=args.dataset,
        output_dir=args.outdir,
        strict=args.strict,
        limit=args.limit
    )
    
    sys.exit(exit_code)


if __name__ == "__main__":
    main()
