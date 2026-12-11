# Assign a teacher account

Student registration requires verified email ownership. Teacher access is assigned by the operator from the Supabase SQL Editor.

1. Ask the intended teacher to register and confirm their email.
2. Check that the address belongs to the person who should manage a class.
3. Replace the example address and run the statement in the portfolio project's SQL Editor.

```sql
update public.profiles as profile
set role = 'teacher'
from auth.users as account
where account.id = profile.id
  and account.email_confirmed_at is not null
  and profile.email = 'teacher@example.com'
returning profile.id, profile.role;
```

The statement returns one row when it updates the intended account. The teacher can then sign in through the **Teacher** tab. Keep this operation in the database administration interface.
