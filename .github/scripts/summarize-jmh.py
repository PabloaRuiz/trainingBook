import json
import math
import sys


with open(sys.argv[1], encoding="utf-8") as result_file:
    results = json.load(result_file)

print("## JMH performance snapshot")
print()
print("Synthetic workload: 12 weeks × 4 sessions × 8 exercises (384 exercises).")
print("Lower time and allocation values are generally better; compare runs on the same runner setup.")
print()
print("| Benchmark | Average time | Error | Allocation per operation |")
print("|---|---:|---:|---:|")

for result in results:
    primary = result["primaryMetric"]
    allocation = result.get("secondaryMetrics", {}).get("gc.alloc.rate.norm", {})
    allocation_value = allocation.get("score")
    error_value = primary.get("scoreError")
    try:
        error_value = float(error_value)
    except (TypeError, ValueError):
        error_value = math.nan
    error_display = (
        f"± {error_value:.3f} {primary['scoreUnit']}"
        if math.isfinite(error_value)
        else "not enough samples"
    )
    allocation_display = (
        f"{allocation_value:.2f} {allocation.get('scoreUnit', 'B/op')}"
        if allocation_value is not None
        else "not reported"
    )
    print(
        f"| `{result['benchmark'].rsplit('.', 1)[-1]}` "
        f"| {primary['score']:.3f} {primary['scoreUnit']} "
        f"| {error_display} "
        f"| {allocation_display} |"
    )

print()
print("This first run establishes a baseline; it does not grade the whole application as optimized or unoptimized.")
