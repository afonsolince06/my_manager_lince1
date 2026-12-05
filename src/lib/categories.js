// Categorias: as de gasto contam em "Gastaste"; as outras são fluxos à parte.
export const CATS = [
  { id: 'Alimentação', nome: 'Refeições & cafetaria', cor: '#338ced', subs: ['Restaurantes', 'Cafetaria', 'Padaria', 'Take-away', 'Snacks', 'Cantina'] },
  { id: 'Mobilidade', nome: 'Mobilidade', cor: '#e76624', subs: ['Uber dia', 'Uber noite', 'Bolt dia', 'Bolt noite', 'Transportes'] },
  { id: 'Educação', nome: 'Universidade', cor: '#00a888', subs: ['Propinas', 'Bar IMS', 'Associações', 'Material'] },
  { id: 'Lazer', nome: 'Lazer & saídas', cor: '#d28e05', subs: ['Saídas', 'Eventos', 'Viagens', 'Barbeiro'] },
  { id: 'Desporto', nome: 'Ginásio & desporto', cor: '#e24d8b', subs: ['Ginásio', 'Provas', 'Material'] },
  { id: 'Supermercado & Casa', nome: 'Supermercado & casa', cor: '#0aac23', subs: ['Supermercado', 'Casa'] },
  { id: 'Subscrições', nome: 'Subscrições', cor: '#9887ef', subs: [] },
  { id: 'Saúde', nome: 'Saúde', cor: '#eb6263', subs: [] },
  { id: 'Compras', nome: 'Compras', cor: '#7aa6c2', subs: ['Roupa', 'Tecnologia'] },
  { id: 'Outros / Por Rever', nome: 'Outros', cor: '#8a8784', subs: [] },
  // fluxos que não são gasto
  { id: 'Apostas & Jogo', nome: 'Apostas', cor: '#c0841a', subs: ['Betclic', 'Betano', 'Por conta de amigo', 'Entre amigos'], fluxo: 'apostas' },
  { id: 'Transferências & Grupo', nome: 'Amigos (sem categoria)', cor: '#a3a3a3', subs: [], fluxo: 'amigos' },
  { id: 'Poupança & Transferências Internas', nome: 'Poupança & entre contas', cor: '#6b6b6b', subs: [], fluxo: 'interno' },
  { id: 'Receitas', nome: 'Receitas', cor: '#86d993', subs: ['Mesada', 'Trabalho', 'Outros'], fluxo: 'receitas' }
]
const BY = Object.fromEntries(CATS.map(c => [c.id, c]))
export const cat = id => BY[id] || { id, nome: id, cor: '#8a8784', subs: [] }
export const catName = id => cat(id).nome
export const isSpend = id => !cat(id).fluxo
export const SPEND_CATS = CATS.filter(c => !c.fluxo)
export const fluxoOf = id => cat(id).fluxo || 'gasto'

// aposta feita na tua conta com dinheiro de um amigo (ele manda, tu apostas, se ganhar devolves)
export const POR_CONTA = 'Por conta de amigo'
export const isPorConta = r => r.categoria === 'Apostas & Jogo' && r.subcategoria === POR_CONTA
