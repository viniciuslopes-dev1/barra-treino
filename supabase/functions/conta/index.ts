// Cria conta, recupera senha com código e apaga conta. O app usa nome + senha, sem e-mail:
// o e-mail interno termina em .invalid e nunca recebe mensagem.
import { createClient } from 'jsr:@supabase/supabase-js@2';

const url = Deno.env.get('SUPABASE_URL')!;
const db = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false, autoRefreshToken: false } });
const CORS = { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'authorization, apikey, content-type, x-client-info', 'access-control-allow-methods': 'POST, OPTIONS' };
const diz = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: { ...CORS, 'content-type': 'application/json' } });
const hex = async (t: string) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)))].map((b) => b.toString(16).padStart(2, '0')).join('');
const chave = (n: string) => n.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
const email = (n: string) => `${chave(n)}@barra.invalid`;
const limpo = (c: string) => String(c ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '');
const LETRAS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const codigo = () => [...crypto.getRandomValues(new Uint8Array(16))].map((b) => LETRAS[b % LETRAS.length]).join('');
const dentroDoLimite = async (c: string, max: number) => { const { data, error } = await db.rpc('srv_limite', { p_chave: c, p_max: max }); if (error) throw error; return data === true; };
const senhaOk = (s: unknown): s is string => typeof s === 'string' && s.length >= 8 && s.length <= 72;

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return diz({ erro: 'metodo' }, 405);
  try {
    const b = await req.json().catch(() => ({}));
    const ip = await hex('barra:' + (req.headers.get('x-forwarded-for') ?? '').split(',')[0].trim());

    if (b.acao === 'criar') {
      const nome = String(b.nome ?? '').trim().replace(/\s+/g, ' ');
      if (nome.length < 3 || nome.length > 20 || chave(nome).length < 3) return diz({ erro: 'nome' }, 400);
      if (!senhaOk(b.senha)) return diz({ erro: 'senha' }, 400);
      if (!(await dentroDoLimite('criar:' + ip, 8))) return diz({ erro: 'limite' }, 429);
      const cor = Number.isInteger(b.cor) && b.cor >= 0 && b.cor <= 5 ? b.cor : 0;
      const { data, error } = await db.auth.admin.createUser({ email: email(nome), password: b.senha, email_confirm: true });
      if (error) { if (error.code === 'email_exists' || error.status === 422) return diz({ erro: error.code === 'weak_password' ? 'senha' : 'existe' }, 409); throw error; }
      const cod = codigo();
      const p = await db.from('perfis').insert({ id: data.user.id, nome, cor });
      const r = p.error ? p : await db.rpc('srv_guardar_codigo', { p_usuario: data.user.id, p_hash: await hex(cod) });
      if (r.error) { await db.auth.admin.deleteUser(data.user.id); throw r.error; }
      return diz({ email: email(nome), codigo: cod });
    }

    if (b.acao === 'recuperar') {
      if (!senhaOk(b.senha)) return diz({ erro: 'senha' }, 400);
      const quem = email(String(b.nome ?? ''));
      if (!(await dentroDoLimite('rec:' + ip, 10)) || !(await dentroDoLimite('rec:' + quem, 10))) return diz({ erro: 'limite' }, 429);
      const { data: uid, error } = await db.rpc('srv_conferir_codigo', { p_email: quem, p_hash: await hex(limpo(b.codigo)) });
      if (error) throw error;
      if (!uid) return diz({ erro: 'codigo' }, 400);
      const cod = codigo();
      const g = await db.rpc('srv_guardar_codigo', { p_usuario: uid, p_hash: await hex(cod) });
      if (g.error) throw g.error;
      const u = await db.auth.admin.updateUserById(uid, { password: b.senha });
      if (u.error) throw u.error;
      return diz({ email: quem, codigo: cod });
    }

    if (b.acao === 'apagar') {
      const { data, error } = await db.auth.getUser((req.headers.get('authorization') ?? '').replace(/^Bearer /i, ''));
      if (error || !data.user) return diz({ erro: 'sessao' }, 401);
      const r = await db.auth.admin.deleteUser(data.user.id);
      if (r.error) throw r.error;
      return diz({ ok: true });
    }
    return diz({ erro: 'acao' }, 400);
  } catch (e) {
    console.error(e);
    return diz({ erro: 'servidor' }, 500);
  }
});
