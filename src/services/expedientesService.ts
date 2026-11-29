import api from './api'
import type { DatosJudiciales, Estado, Etapa, Expediente, Fuero } from '../types/expediente'
import type { Paginado } from '../types/paginado'


export interface FiltrosExpedientes {
  q?: string
  estado?: Estado
  fuero?: Fuero
  etapa?: Etapa
  cliente?: string
  page?: number
  limit?: number
}

export async function listarExpedientes(filtros: FiltrosExpedientes) {
  const res = await api.get<Paginado<Expediente>>('/expedientes', { params: filtros })
  return res.data
}

export interface DatosExpediente {
  caratula: string
  cliente: string
  fuero: Fuero
  etapa: Etapa
  fechaInicio: string
  datosJudiciales?: DatosJudiciales
}

export async function obtenerExpediente(id: string) {
  const res = await api.get<Expediente>(`/expedientes/${id}`)
  return res.data
}

export async function crearExpediente(datos: DatosExpediente) {
  const res = await api.post<Expediente>('/expedientes', datos)
  return res.data
}

export async function actualizarExpediente(id: string, datos: Partial<DatosExpediente>) {
  const res = await api.put<Expediente>(`/expedientes/${id}`, datos)
  return res.data
}

export async function cambiarEstadoExpediente(id: string, estado: Estado) {
  const res = await api.patch<Expediente>(`/expedientes/${id}/estado`, { estado })
  return res.data
}

export async function transferirExpediente(id: string, abogadoId: string) {
  const res = await api.patch<Expediente>(`/expedientes/${id}/responsable`, { abogadoId })
  return res.data
}