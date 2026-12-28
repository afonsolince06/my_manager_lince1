// Categorias: as de gasto contam em "Gastaste"; as outras são fluxos à parte.
export const CATS = [
  { id: 'Alimentação', ic: 'food', nome: 'Refeições & cafetaria', cor: '#338ced', subs: ['Refeições IMS', 'Restaurantes', 'Cafetaria', 'Padaria', 'Take-away', 'Snacks', 'Cantina'] },
  { id: 'Mobilidade', ic: 'car', nome: 'Mobilidade', cor: '#e76624', subs: ['TVDE dia', 'TVDE noite', 'Transportes'] },
  { id: 'Educação', ic: 'cap', nome: 'Universidade', cor: '#00a888', subs: ['Propinas', 'Associações', 'Material'] },
  { id: 'Lazer', ic: 'party', nome: 'Lazer & saídas', cor: '#d28e05', subs: ['Saídas', 'Eventos', 'Viagens', 'Barbeiro'] },
  { id: 'Desporto', ic: 'gym', nome: 'Desporto', cor: '#e24d8b', subs: ['Provas', 'Material', 'Outros'] },
  { id: 'Supermercado & Casa', ic: 'cart', nome: 'Supermercado & casa', cor: '#0aac23', subs: ['Supermercado', 'Casa'] },
  { id: 'Subscrições', ic: 'repeat', nome: 'Subscrições', cor: '#9887ef', subs: ['Fitness Up', 'Claude Pro', 'ChatGPT', 'Outras'] },
  { id: 'Saúde', ic: 'heart', nome: 'Saúde', cor: '#eb6263', subs: [] },
  { id: 'Compras', ic: 'bag', nome: 'Compras', cor: '#7aa6c2', subs: ['Roupa', 'Tecnologia'] },
  { id: 'Outros / Por Rever', ic: 'help', nome: 'Outros', cor: '#8a8784', subs: [] },
  // fluxos que não são gasto
  { id: 'Apostas & Jogo', ic: 'dice', nome: 'Apostas', cor: '#c0841a', subs: ['Betclic', 'Betano', 'Por conta de amigo', 'Entre amigos'], fluxo: 'apostas' },
  { id: 'Transferências & Grupo', ic: 'users', nome: 'Amigos (sem categoria)', cor: '#a3a3a3', subs: [], fluxo: 'amigos' },
  { id: 'Poupança & Transferências Internas', ic: 'swap', nome: 'Poupança & entre contas', cor: '#6b6b6b', subs: [], fluxo: 'interno' },
  { id: 'Receitas', ic: 'income', nome: 'Receitas', cor: '#86d993', subs: ['Mesada', 'Trabalho', 'Outros'], fluxo: 'receitas' }
]
const BY = Object.fromEntries(CATS.map(c => [c.id, c]))
export const cat = id => BY[id] || { id, nome: id, cor: '#8a8784', subs: [] }
export const catName = id => cat(id).nome
export const isSpend = id => !cat(id).fluxo
export const SPEND_CATS = CATS.filter(c => !c.fluxo)
export const fluxoOf = id => cat(id).fluxo || 'gasto'

// Uber e Bolt contam igual: só interessa se foi de dia ou à noite (a marca fica na descrição)
export const TVDE_RE = /\b(uber|bolt|tvde)\b/i

// aposta feita na tua conta com dinheiro de um amigo (ele manda, tu apostas, se ganhar devolves)
export const POR_CONTA = 'Por conta de amigo'
export const isPorConta = r => r.categoria === 'Apostas & Jogo' && r.subcategoria === POR_CONTA

// regras fixas por descrição (servem ao registar e ao importar extratos)
export const RULES = [
  [/\bfitness ?up\b/i, 'Subscrições', 'Fitness Up'],
  [/\b(claude|anthropic)\b/i, 'Subscrições', 'Claude Pro'],
  [/\b(chat ?gpt|openai)\b/i, 'Subscrições', 'ChatGPT'],
  [/\b(bar|cantina|refei[cç][aã]o|almo[cç]o|jantar|lanche)\b.*\bims\b|\bims\b.*\b(bar|cantina|refei[cç][aã]o|almo[cç]o|jantar|lanche)\b/i, 'Alimentação', 'Refeições IMS']
]
// a Lara recebe todos os meses a parte do ChatGPT
export const PERSON_RULES = { Lara: ['Subscrições', 'ChatGPT'] }
export function ruleFor (desc, pessoa) {
  for (const [re, c, sub] of RULES) if (re.test(desc || '')) return { categoria: c, subcategoria: sub }
  const p = pessoa && PERSON_RULES[pessoa.split(' ')[0]]
  return p ? { categoria: p[0], subcategoria: p[1] } : null
}
