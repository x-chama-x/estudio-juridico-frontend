import api from './api'
import type { AbogadoResumen } from '../types/expediente'

export async function listarAbogados() {
  const res = await api.get<AbogadoResumen[]>('/usuarios/abogados')
  return res.data
}