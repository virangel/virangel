# Diagnóstico comercial: scripts

Scripts que geraram o diagnóstico comercial de 15/12/2026. Sem dados: as bases, os arquivos intermediários (pkl, json) e as saídas (xlsx, pptx, pdf, png) ficam fora do repositório.

Ordem de execução, a partir de uma pasta de trabalho com `data/`, `nf/` e `so/`:

1. `load.py`: lê as bases de varejo e os resultados por gerência (`data/v.pkl`, `data/r.pkl`).
2. `model.py`: modelo de margem e regionais sobre a base de varejo (`data/vm.pkl`, depois renomeado para `data/vm_old.pkl`).
3. `loadnf.py <planilha de notas> nf/nf.pkl`: lê as notas fiscais.
4. `vmnf.py`: base única das notas com margem, regional e DNA (`data/vm.pkl`).
5. `diag.py`: calcula todas as tabelas do diagnóstico (`data/diag.pkl`). Precisa de `so/so2.pkl` (sell out tratado).
6. `xl.py <saída.xlsx>`: Excel de 22 abas. Precisa de `data/riscos.pkl`.
7. `tojson.py`: `data/diag.json` para o book.
8. `dg_head.js`: cabeçalho do gerador do book (tema, layouts, tabelas e gráficos).

Ficaram fora por terem nomes de clientes escritos no código: `texts.py` (riscos, matriz de gestão e memória de cálculo, gera `data/riscos.pkl`), `dg_body.js` (slides do book) e `so.py` (tratamento do sell out, gera `so/so2.pkl`). Sem eles, os passos 5 a 8 não rodam de ponta a ponta.
