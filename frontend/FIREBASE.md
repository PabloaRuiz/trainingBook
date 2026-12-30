# Firebase do TrainingBook

O app compila e abre sem um projeto Firebase. O login fica visível e avisa que a autenticação ainda não foi configurada. **Continuar sem conta** segue funcionando.

Quando o projeto existir, no plano Spark:

1. Crie um app Android com o pacote `com.trainingbook.app`.
2. Cadastre estes fingerprints do keystore de debug versionado em `frontend/android/app/debug.keystore`:
   - SHA-1: `1D:78:09:B5:FF:76:19:11:A6:DC:BD:35:10:09:A0:69:64:D3:55:C7`
   - SHA-256: `0B:14:3D:76:56:3D:C6:07:95:62:75:55:25:2F:90:97:56:F9:ED:35:D6:FC:69:12:22:19:85:54:C8:09:CF:48`
3. Ative Authentication com **E-mail/senha** e **Google**. Não é necessário SMS.
4. Baixe `google-services.json` e coloque em `frontend/android/app/google-services.json`.
5. Crie também um app Web e cole o config em `frontend/src/auth/firebaseConfig.ts`:
   - `apiKey`
   - `authDomain`
   - `projectId`
   - `appId`
6. Rode `npm run build` e `npx cap sync android` em `frontend/`.

Os treinos continuam em `trainingbook.device.v1`. A conta só identifica a pessoa; a sincronização na nuvem fica para depois.
