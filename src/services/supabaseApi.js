import { supabase, hasSupabase } from '../lib/supabaseClient'

export async function fetchProducts() {
  if (!hasSupabase) return []
  const { data, error } = await supabase.from('products').select('*').eq('active', true)
  if (error) throw error
  return data || []
}

export async function createOrder(order, items) {
  if (!hasSupabase) return null
  const { data, error } = await supabase.from('orders').insert(order).select().single()
  if (error) throw error
  if (items?.length) {
    const rows = items.map(i => ({ ...i, order_id: data.id }))
    const { error: itemError } = await supabase.from('order_items').insert(rows)
    if (itemError) throw itemError
  }
  return data
}

export async function toggleFavorite(customerId, productId) {
  if (!hasSupabase) return null
  const { data: existing } = await supabase
    .from('favorites')
    .select('id')
    .eq('customer_id', customerId)
    .eq('product_id', productId)
    .maybeSingle()

  if (existing) {
    await supabase.from('favorites').delete().eq('id', existing.id)
    return false
  }

  await supabase.from('favorites').insert({ customer_id: customerId, product_id: productId })
  return true
}
