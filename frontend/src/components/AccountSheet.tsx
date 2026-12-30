import { Modal } from './Modal'
import { useAuth } from '../context/AuthContext'

export function AccountSheet({ onClose }: { onClose: () => void }) {
  const auth = useAuth()
  const signedIn = auth.status === 'signed-in' && auth.user

  return (
    <Modal title="Conta" onClose={onClose}>
      {signedIn ? (
        <div className="account-sheet">
          <p className="account-name">{auth.user?.displayName || 'Conta TrainingBook'}</p>
          <p className="account-email">{auth.user?.email || 'E-mail não informado'}</p>
          <p className="account-note">Os treinos deste aparelho continuam salvos aqui.</p>
          <button
            className="button secondary"
            type="button"
            onClick={() => {
              void auth.signOut().then(onClose)
            }}
          >
            Sair
          </button>
        </div>
      ) : (
        <div className="account-sheet">
          <p className="account-name">Sem conta</p>
          <p className="account-note">Você está usando o TrainingBook só neste aparelho.</p>
          <button
            className="button primary"
            type="button"
            onClick={() => {
              auth.requestLogin()
              onClose()
            }}
          >
            Entrar
          </button>
        </div>
      )}
    </Modal>
  )
}
