import { Capacitor } from '@capacitor/core'
import { Directory, Filesystem } from '@capacitor/filesystem'
import { Share } from '@capacitor/share'

const FILE_NAME = 'modelo-treino.xlsx'

export async function saveTemplateSpreadsheet(event?: { preventDefault: () => void }) {
  event?.preventDefault()
  const response = await fetch(`/${FILE_NAME}`)
  if (!response.ok) throw new Error('Não foi possível abrir o modelo da planilha.')
  const blob = await response.blob()

  if (Capacitor.isNativePlatform()) {
    const data = await blobToBase64(blob)
    await Filesystem.writeFile({ path: FILE_NAME, data, directory: Directory.Cache })
    const saved = await Filesystem.getUri({ path: FILE_NAME, directory: Directory.Cache })
    await Share.share({
      title: 'Modelo de treino',
      text: 'Planilha modelo do TrainingBook',
      files: [saved.uri],
      dialogTitle: 'Salvar a planilha',
    })
    return
  }

  const file = new File([blob], FILE_NAME, {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  })
  if (navigator.canShare?.({ files: [file] })) {
    await navigator.share({ files: [file], title: 'Modelo de treino' })
    return
  }

  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = FILE_NAME
  link.click()
  URL.revokeObjectURL(url)
}

function blobToBase64(blob: Blob) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      const result = String(reader.result || '')
      resolve(result.includes(',') ? result.slice(result.indexOf(',') + 1) : result)
    }
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(blob)
  })
}
