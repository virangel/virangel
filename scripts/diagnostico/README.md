# Diagnóstico comercial: scripts

Scripts que geraram o diagnóstico comercial de 15/12/2026. Sem dados: as bases, os arquivos de apoio, os intermediários (pkl, json, csv) e as saídas (xlsx, pptx, pdf, png) ficam fora do repositório. Nenhum script tem nome de cliente ou distribuidor escrito no código.

## Arquivos de apoio (fora do repositório)

Ficam na pasta de trabalho, junto com as bases. Separador `;`, UTF-8.

- `so/de_para_distribuidores.csv`, com as colunas `agente_sell_out;codigo_cliente_nf;grupo`. Liga cada agente do sell out ao código do cliente nas notas fiscais. O `grupo` soma as filiais de um mesmo distribuidor. O `so.py` para se aparecer no sell out um agente que não está no arquivo.
- `data/nomes_exibicao.csv`, com as colunas `nome_base;rede;praca`. Dá o nome que aparece nos textos para um grupo da base, por exemplo a rede e a praça de uma conta nacional. Um grupo sem linha no arquivo aparece com o nome da base.

## Como as contas citadas nos textos são escolhidas

`texts.py` escolhe as contas pelos dados, não pelo nome:

- **Concentração em atacarejo:** grupos do subcanal Cash nacional entre os 10 maiores grupos da empresa.
- **Margem baixa:** o grupo de menor % de margem entre os 10 maiores.
- **Contas nacionais do plano de ação:** os 4 maiores grupos da gerência Key Account, primeiro os do subcanal Key Account e depois os de cash.
- **Maior cliente do Sul e da exportação:** o primeiro grupo em faturamento de cada um.

Um distribuidor que não informa R$ no sell out (soma zero no ano) fica fora das contas em reais.

## Ordem de execução

Rodar a partir de uma pasta de trabalho com `data/`, `nf/` e `so/`.

1. `load.py`: lê as bases de varejo e os resultados por gerência (`data/v.pkl`, `data/r.pkl`).
2. `model.py`: modelo de margem e regionais sobre a base de varejo (`data/vm.pkl`, depois renomeado para `data/vm_old.pkl`).
3. `loadnf.py <planilha de notas> nf/nf.pkl`: lê as notas fiscais.
4. `vmnf.py`: base única das notas com margem, regional e DNA (`data/vm.pkl`).
5. `loadso.py <planilha de sell out>`: lê o sell out dos distribuidores (`so/so.pkl`).
6. `so.py`: trata o sell out com o de-para (`so/so2.pkl`, `so/ci.pkl`, `data/so.json`). Usa `data/prod.json` do painel se existir; sem ele, só falta o campo de PDVs diretos do `so.json`, que o diagnóstico não usa.
7. `diag.py`: calcula todas as tabelas do diagnóstico (`data/diag.pkl`).
8. `texts.py`: riscos, matriz de gestão, memória de cálculo e nomes das contas citadas (`data/riscos.pkl`).
9. `tojson.py`: `data/diag.json` para o book.
10. `xl.py <saída.xlsx>`: Excel de 22 abas.
11. Book em PowerPoint:

```bash
cat dg_head.js dg_body.js > dg.js && node dg.js <pasta de saída>
```

`dg.js` lê `data/diag.json` da própria pasta e precisa do pacote `pptxgenjs`.

## Conferência

Reprocessado de ponta a ponta em 15/12/2026 e comparado com a versão original:

- **Excel:** 1 célula diferente em 1.132.565.
- **Book:** 1 linha de texto diferente.

As duas diferenças vêm de números que estavam digitados e arredondados no código antigo. Agora saem da base:

- **Margem da conta de menor margem entre os 10 maiores grupos, aba 20_RISCOS:** 1,7% (era 1,8%; o valor é 1,7499%).
- **Faturamento da mesma conta, slide de rentabilidade:** R$ 37,5 mi (era R$ 37,6 mi; o valor é R$ 37,55 mi).
