"""Exercita a leitura no dispositivo com dois PDFs sintéticos, sem conta nem upload."""
import os
from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    binary = os.environ.get("CHROMIUM")
    browser = p.chromium.launch(executable_path=binary, args=["--no-sandbox"])
    tab = browser.new_page(service_workers="block")
    tab.route("https://**/*", lambda route: route.abort())
    tab.goto(os.getenv("UNYO_TEST_URL", "http://localhost:3010/app/?exemplos=1"))
    paper = browser.new_page()

    def report(date, amount):
        paper.set_content(f"<p>Data de coleta: {date}</p><p>Ferro sérico: {amount} µg/dL 50 a 140</p>")
        return list(paper.pdf())

    # Ordem de envio inversa e separador decimal brasileiro.
    rows = tab.evaluate("""async files => {
        const reports = await Promise.all(files.map(f => readLabPdf(new Uint8Array(f).buffer)))
        return compareLabs(reports).rows
    }""", [report("23/12/2025", "70"), report("20/12/2025", "35,5")])
    assert len(rows) == 1, rows
    pair = rows[0]
    assert pair["trend"] == "Subiu" and pair["y"]["value"] == 35.5
    assert pair["note"].startswith("Passou para dentro")
    browser.close()
    print("OK · PDFs de texto e comparação local")
