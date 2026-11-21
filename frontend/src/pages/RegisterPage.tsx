import { Navigate, useNavigate } from 'react-router'
import { AuthForm } from '../components/AuthForm'
import { useAuth } from '../context/AuthContext'

export function RegisterPage() {
  const { state, register } = useAuth()
  const navigate = useNavigate()

  if (state.status === 'authenticated') {
    return <Navigate to="/" replace />
  }

  return (
    <AuthForm
      mode="register"
      title="Criar conta no TrainingBook"
      subtitle="Cadastre seu usuário para manter os planejamentos isolados por pessoa."
      actionLabel="Criar conta"
      switchHref="/login"
      switchLabel="Já tenho conta"
      onSubmit={async (input) => {
        await register(input)
        navigate('/')
      }}
    />
  )
}
