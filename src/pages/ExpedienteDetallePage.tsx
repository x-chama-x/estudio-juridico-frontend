import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { isAxiosError } from 'axios'
import {
  Alert,
  Button,
  Descriptions,
  message,
  Modal,
  Popconfirm,
  Result,
  Select,
  Space,
  Spin,
  Tag,
  Tooltip,
  Typography,
  type DescriptionsProps,
} from 'antd'
import { cambiarEstadoExpediente, obtenerExpediente, transferirExpediente } from '../services/expedientesService'
import { listarAbogados } from '../services/usuariosService'
import type { AbogadoResumen, Estado, Expediente } from '../types/expediente'
import { documentoCliente, nombreCliente } from '../utils/clientes'
import {
  COLORES_ESTADO,
  formatearFecha,
  NOMBRES_ESTADO,
  NOMBRES_ETAPA,
  NOMBRES_FUERO,
  NOMBRES_JURISDICCION,
  numeroExpediente,
} from '../utils/expedientes'
import { mensajeDeError } from '../utils/errores'
import { useAuth } from '../context/AuthContext'
import ExpedienteFormModal from '../components/ExpedienteFormModal'

function ExpedienteDetallePage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { usuario } = useAuth()

  const [expediente, setExpediente] = useState<Expediente | null>(null)
  const [cargando, setCargando] = useState(true)
  const [codigoError, setCodigoError] = useState<number | null>(null)
  const [error, setError] = useState<string | null>(null)

  const [editando, setEditando] = useState(false)
  const [transfiriendo, setTransfiriendo] = useState(false)
  const [abogados, setAbogados] = useState<AbogadoResumen[]>([])
  const [abogadoDestino, setAbogadoDestino] = useState<string | undefined>(undefined)
  const [guardandoTransferencia, setGuardandoTransferencia] = useState(false)

  useEffect(() => {
    if (!id) return
    let ignorar = false
    setCargando(true)
    setError(null)
    setCodigoError(null)

    obtenerExpediente(id)
      .then((res) => {
        if (!ignorar) setExpediente(res)
      })
      .catch((err) => {
        if (ignorar) return
        const status = isAxiosError(err) ? err.response?.status : undefined
        if (status === 403 || status === 404 || status === 400) {
          setCodigoError(status)
        } else {
          setError(mensajeDeError(err))
        }
      })
      .finally(() => {
        if (!ignorar) setCargando(false)
      })

    return () => {
      ignorar = true
    }
  }, [id])

  const volver = (
    <Button type="primary" onClick={() => navigate('/expedientes')}>
      Volver a expedientes
    </Button>
  )

  if (cargando) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', marginTop: 80 }}>
        <Spin size="large" />
      </div>
    )
  }

  if (codigoError === 403) {
    return <Result status="403" title="Sin acceso" subTitle="Este expediente está a cargo de otro abogado." extra={volver} />
  }

  if (codigoError) {
    return <Result status="404" title="Expediente no encontrado" extra={volver} />
  }

  if (error || !expediente) {
    return <Alert type="error" message={error ?? 'No se pudo cargar el expediente'} showIcon />
  }

  const esResponsable = usuario?.id === expediente.abogadoResponsable._id
  const archivado = expediente.estado === 'archivado'

  const cambiarEstado = async (nuevo: Estado) => {
    try {
      const actualizado = await cambiarEstadoExpediente(expediente._id, nuevo)
      setExpediente(actualizado)
      message.success(`Estado cambiado a "${NOMBRES_ESTADO[nuevo]}"`)
    } catch (err) {
      message.error(mensajeDeError(err))
    }
  }

  const abrirTransferencia = async () => {
    setAbogadoDestino(undefined)
    setTransfiriendo(true)
    try {
      setAbogados(await listarAbogados())
    } catch (err) {
      message.error(mensajeDeError(err))
    }
  }

  const confirmarTransferencia = async () => {
    if (!abogadoDestino) {
      message.warning('Elegí un abogado')
      return
    }
    setGuardandoTransferencia(true)
    try {
      await transferirExpediente(expediente._id, abogadoDestino)
      message.success('Expediente transferido')
      navigate('/expedientes', { replace: true })
    } catch (err) {
      message.error(mensajeDeError(err))
    } finally {
      setGuardandoTransferencia(false)
    }
  }

  const datos = expediente.datosJudiciales
  const items: DescriptionsProps['items'] = [
    {
      key: 'cliente',
      label: 'Cliente',
      children: `${nombreCliente(expediente.cliente)} (${documentoCliente(expediente.cliente)})`,
    },
    { key: 'fuero', label: 'Fuero', children: NOMBRES_FUERO[expediente.fuero] },
    { key: 'etapa', label: 'Etapa', children: NOMBRES_ETAPA[expediente.etapa] },
    {
      key: 'estado',
      label: 'Estado',
      children: <Tag color={COLORES_ESTADO[expediente.estado]}>{NOMBRES_ESTADO[expediente.estado]}</Tag>,
    },
    { key: 'inicio', label: 'Fecha de inicio', children: formatearFecha(expediente.fechaInicio) },
    {
      key: 'responsable',
      label: 'Abogado responsable',
      children: `${expediente.abogadoResponsable.apellido}, ${expediente.abogadoResponsable.nombre}`,
    },
    ...(expediente.etapa === 'judicial'
      ? [
          {
            key: 'jurisdiccion',
            label: 'Jurisdicción',
            children: datos?.jurisdiccion ? NOMBRES_JURISDICCION[datos.jurisdiccion] : '—',
          },
          { key: 'numero', label: 'N° de expediente', children: numeroExpediente(expediente) },
          { key: 'juzgado', label: 'Juzgado', children: datos?.juzgado || '—' },
          { key: 'secretaria', label: 'Secretaría', children: datos?.secretaria || '—' },
        ]
      : []),
  ]

  return (
    <>
      <Button type="link" onClick={() => navigate('/expedientes')} style={{ paddingInline: 0 }}>
        ← Volver a expedientes
      </Button>

      <Typography.Title level={3} style={{ marginTop: 8 }}>
        {expediente.caratula}
      </Typography.Title>

      {esResponsable ? (
        <Space wrap style={{ marginBottom: 16 }}>
          <Tooltip title={archivado ? 'Reabrí el expediente para poder editarlo' : undefined}>
            <Button onClick={() => setEditando(true)} disabled={archivado}>
              Editar
            </Button>
          </Tooltip>

          {archivado ? (
            <Button onClick={() => cambiarEstado('en_tramite')}>Reabrir</Button>
          ) : (
            <>
              {expediente.estado === 'en_tramite' ? (
                <Button onClick={() => cambiarEstado('en_espera')}>Poner en espera</Button>
              ) : (
                <Button onClick={() => cambiarEstado('en_tramite')}>Pasar a en trámite</Button>
              )}
              <Popconfirm
                title="¿Archivar este expediente?"
                description="No se podrá editar hasta que lo reabras."
                okText="Archivar"
                cancelText="Cancelar"
                onConfirm={() => cambiarEstado('archivado')}
              >
                <Button danger>Archivar</Button>
              </Popconfirm>
            </>
          )}

          <Button onClick={abrirTransferencia}>Transferir</Button>
        </Space>
      ) : (
        <Typography.Paragraph type="secondary">
          Solo el abogado responsable puede modificar este expediente.
        </Typography.Paragraph>
      )}

      <Descriptions bordered column={1} items={items} />

      <ExpedienteFormModal
        abierto={editando}
        expediente={expediente}
        onCerrar={() => setEditando(false)}
        onGuardado={(guardado) => {
          setEditando(false)
          setExpediente(guardado)
          message.success('Expediente actualizado')
        }}
      />

      <Modal
        title="Transferir expediente"
        open={transfiriendo}
        onCancel={() => setTransfiriendo(false)}
        onOk={confirmarTransferencia}
        okText="Transferir"
        cancelText="Cancelar"
        confirmLoading={guardandoTransferencia}
      >
        <Typography.Paragraph>
          El expediente pasará al abogado que elijas. Después de transferirlo, vas a dejar de tener acceso.
        </Typography.Paragraph>
        <Select
          placeholder="Elegí un abogado"
          style={{ width: '100%' }}
          value={abogadoDestino}
          onChange={setAbogadoDestino}
          options={abogados
            .filter((abogado) => abogado._id !== usuario?.id)
            .map((abogado) => ({ value: abogado._id, label: `${abogado.apellido}, ${abogado.nombre}` }))}
        />
      </Modal>
    </>
  )
}

export default ExpedienteDetallePage
