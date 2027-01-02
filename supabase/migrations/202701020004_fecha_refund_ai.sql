-- Aplicar só depois de publicar "assistente" e "saude" com refund_ai_for. Ninguém mais devolve o próprio pedido de IA.
revoke all on function public.refund_ai() from public, anon, authenticated;
