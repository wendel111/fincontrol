# Ligar a nuvem (Supabase), uns 10 minutos

1. Crie uma conta em https://supabase.com e um projeto novo (região: South America / São Paulo).
2. **SQL Editor → New query**: cole o conteúdo de `supabase/schema.sql` e clique em **Run**.
3. **Authentication → URL Configuration**:
   - Site URL: `https://wendel111.github.io/fincontrol/` (ou o seu domínio)
   - Redirect URLs: adicione o mesmo endereço.
4. **Authentication → Providers → Email**: deixe ligado (o login é por link enviado ao e-mail, sem senha).
5. **Project Settings → API**: copie a *Project URL* e a chave *anon public*.
6. No `index.html`, procure `window.FC_CLOUD={url:"",anonKey:""}` e preencha os dois valores.
   - A chave *anon* foi feita para ficar no app; a segurança vem das regras do passo 2.
   - **Nunca** coloque a chave *service_role* no app.
7. Publique. Em Ajustes aparece "Conta e sincronização".

Plano gratuito: o Supabase pausa projetos parados por muito tempo e envia poucos e-mails por hora com o servidor padrão.
Quando houver muitos usuários, configure um SMTP próprio em Authentication → Emails.
