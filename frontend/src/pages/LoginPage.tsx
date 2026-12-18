import { Navigate, useNavigate } from 'react-router'
import { AuthForm } from '../components/AuthForm'
import { useAuth } from '../context/AuthContext'

export function LoginPage() {
  const { state, login } = useAuth()
  const navigate = useNavigate()

  if (state.status === 'authenticated') {
    return <Navigate to="/" replace />
  }

  return (
    <AuthForm
      mode="login"
      title="Entrar no TrainingBook"
      subtitle="Seus planejamentos, treinos e métricas ficam nesta conta."
      actionLabel="Entrar"
      switchHref="/cadastro"
      switchLabel="Criar nova conta"
      onSubmit={async (input) => {
        await login(input)
        navigate('/')
      }}
    />
  )
}
