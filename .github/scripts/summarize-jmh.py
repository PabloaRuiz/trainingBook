import json
import math
import sys


with open(sys.argv[1], encoding="utf-8") as result_file:
    results = json.load(result_file)

print("## Resumo de desempenho JMH")
print()
print("Carga sintética: 12 semanas × 4 sessões × 8 exercícios (384 exercícios).")
print("Compare execuções feitas com o mesmo runner e a mesma configuração do benchmark.")
print()
print("| Benchmark | Tempo médio por operação | Incerteza JMH (99,9%) | Memória alocada por operação | Taxa de alocação | GC na medição |")
print("|---|---:|---:|---:|---:|---:|")

for result in results:
    primary = result["primaryMetric"]
    metrics = result.get("secondaryMetrics", {})
    allocation = metrics.get("gc.alloc.rate.norm", {})
    allocation_rate = metrics.get("gc.alloc.rate", {})
    gc_count = metrics.get("gc.count", {}).get("score")
    gc_time = metrics.get("gc.time", {}).get("score")

    error_value = primary.get("scoreError")
    try:
        error_value = float(error_value)
    except (TypeError, ValueError):
        error_value = math.nan
    error_display = (
        f"± {error_value:.3f} {primary['scoreUnit']}"
        if math.isfinite(error_value)
        else "amostras insuficientes"
    )
    allocation_value = allocation.get("score")
    allocation_display = (
        f"{allocation_value:.2f} {allocation.get('scoreUnit', 'B/op')}"
        if allocation_value is not None
        else "não informado"
    )
    rate_display = (
        f"{allocation_rate['score']:.2f} {allocation_rate.get('scoreUnit', 'MB/sec')}"
        if allocation_rate.get("score") is not None
        else "não informada"
    )
    gc_display = (
        f"{gc_count:.0f} eventos / {gc_time:.0f} ms"
        if gc_count is not None and gc_time is not None
        else "não informado"
    )
    print(
        f"| `{result['benchmark'].rsplit('.', 1)[-1]}` "
        f"| {primary['score']:.3f} {primary['scoreUnit']} "
        f"| {error_display} "
        f"| {allocation_display} "
        f"| {rate_display} "
        f"| {gc_display} |"
    )

print()
print("- **Tempo médio:** duração média de uma chamada do benchmark; não é percentual de uso de CPU.")
print("- **Incerteza JMH:** margem estatística estimada pelo JMH; `amostras insuficientes` indica que não foi possível estimá-la.")
print("- **Memória alocada/operação:** bytes criados por chamada, incluindo objetos temporários; não representa pico de heap nem memória retida.")
print("- **Taxa de alocação:** volume alocado por segundo durante a medição.")
print("- **GC na medição:** quantidade de eventos e tempo total de coleta observado nas iterações; não é uma pausa por operação.")
print()
print("Esta medição descreve apenas o cenário sintético acima. Ela não classifica a aplicação inteira como otimizada ou não.")
