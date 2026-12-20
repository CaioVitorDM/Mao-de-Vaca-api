export const expenseCategories = [
  'Moradia',
  'Alimentação',
  'Transporte',
  'Lazer',
  'Cuidados pessoais',
  'Telefonia',
  'Esportes',
  'Assinaturas',
  'Impostos e taxas',
  'Família',
  'Cartão de crédito',
  'Reserva financeira',
  'Outros',
] as const

export const incomeCategories = ['Salário', 'Outras receitas'] as const

export function categoryCatalog() {
  return { expense: expenseCategories, income: incomeCategories }
}
