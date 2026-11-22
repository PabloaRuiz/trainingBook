import glob
import os
import sys
import xml.etree.ElementTree as ET
from pathlib import Path


def collect_tests(root):
    results = {}
    sources = [
        ("Backend", Path(root) / "target/surefire-reports/TEST-*.xml"),
        ("Frontend", Path(root) / "frontend/target/vitest-junit.xml"),
    ]

    for category, pattern in sources:
        for report_path in glob.glob(str(pattern)):
            try:
                report = ET.parse(report_path).getroot()
            except ET.ParseError:
                continue
            for case in report.findall(".//testcase"):
                class_name = case.get("classname") or Path(report_path).stem
                test_name = case.get("name") or "(sem nome)"
                key = f"{category}::{class_name}::{test_name}"
                try:
                    duration_ms = float(case.get("time", "0")) * 1000
                except ValueError:
                    duration_ms = 0.0
                if case.find("failure") is not None or case.find("error") is not None:
                    status = "falhou"
                elif case.find("skipped") is not None:
                    status = "ignorado"
                else:
                    status = "passou"
                entry = results.setdefault(key, {"durations": [], "statuses": []})
                entry["durations"].append(duration_ms)
                entry["statuses"].append(status)

    return results


def format_duration(test):
    if test is None:
        return "—"
    return f"{sum(test['durations']) / len(test['durations']):.1f} ms"


def format_status(test):
    if test is None:
        return "—"
    return ", ".join(sorted(set(test["statuses"])))


base = collect_tests(sys.argv[1])
candidate = collect_tests(sys.argv[2])
shared = set(base) & set(candidate)
new = set(candidate) - set(base)
removed = set(base) - set(candidate)

print("## Comparação de duração dos testes")
print()
print(
    f"Comandos dos testes: frontend `main` **{os.getenv('BASE_FRONTEND_STATUS', 'desconhecido')}** / "
    f"PR **{os.getenv('PR_FRONTEND_STATUS', 'desconhecido')}**; backend `main` **{os.getenv('BASE_BACKEND_STATUS', 'desconhecido')}** / "
    f"PR **{os.getenv('PR_BACKEND_STATUS', 'desconhecido')}**."
)
print(
    f"Testes comparáveis: {len(shared)}; novos na PR: {len(new)}; ausentes na PR: {len(removed)}."
)
print("A duração vem dos relatórios JUnit do Surefire e Vitest; os testes novos não têm baseline.")
print()
print("| Teste | `main` | PR | Variação | Status `main` | Status PR |")
print("|---|---:|---:|---:|---|---|")

for key in sorted(base.keys() | candidate.keys()):
    old = base.get(key)
    current = candidate.get(key)
    if old is None:
        delta = "novo"
    elif current is None:
        delta = "ausente na PR"
    else:
        old_time = sum(old["durations"]) / len(old["durations"])
        current_time = sum(current["durations"]) / len(current["durations"])
        delta = "—" if old_time == 0 else f"{((current_time - old_time) / old_time) * 100:+.1f}%"

    label = key.replace("|", "\\|").replace("`", "'")
    print(
        f"| `{label}` | {format_duration(old)} | {format_duration(current)} | {delta} "
        f"| {format_status(old)} | {format_status(current)} |"
    )

if not base and not candidate:
    print("| Nenhum caso de teste encontrado nos relatórios | — | — | — | — | — |")

print()
print("Diferenças pequenas podem vir da JVM, do banco ou do runner; use esta tabela como diagnóstico, não como um limite automático de aprovação.")
