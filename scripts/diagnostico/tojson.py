import pickle, json, pandas as pd, numpy as np
D = pickle.load(open('data/diag.pkl','rb')); T, K = D['T'], D['K']; R = pickle.load(open('data/riscos.pkl','rb'))
def conv(df):
    if isinstance(df, pd.Series): df = df.to_frame('v')
    df = df[~df.index.duplicated()] if df.index.has_duplicates else df
    idx = [' | '.join(map(str, i)) if isinstance(i, tuple) else str(i) for i in df.index]
    out = {}
    for i, (_, row) in zip(idx, df.iterrows()):
        out[i] = {str(c): (None if (isinstance(x, float) and (np.isnan(x) or np.isinf(x))) else (x.item() if hasattr(x, 'item') else x)) for c, x in row.items()}
    return {'idx': idx, 'd': out}
J = {k: conv(v) for k, v in T.items() if k not in ('op_mix_cli', 'op_rea_cli', 'malha', 'vend', 'ft_vend', 'dens_vend', 'pareto')}
par = T['pareto']; pts = [0.01, 0.02, 0.05, 0.1, 0.2, 0.3, 0.5, 0.75, 1.0]
J['pareto'] = [[p, float(par.pct_rs[par.pct_grupos <= p].max())] for p in pts]
J['malha'] = conv(T['malha'].groupby(['G', 'Modelo']).sum(numeric_only=True))
J['riscos'] = R['riscos'].values.tolist(); J['gestao'] = R['gestao'].values.tolist(); J['nomes'] = R['nomes']
J['K'] = json.loads(json.dumps(K, default=float))
json.dump(J, open('data/diag.json', 'w'), ensure_ascii=False, default=float)
print('ok', len(json.dumps(J, default=float)))
