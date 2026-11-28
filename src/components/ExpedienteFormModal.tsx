import { useEffect, useState } from 'react'
import { Alert, Form, Input, InputNumber, Modal, Select } from 'antd'
import type { Expediente } from '../types/expediente'
import type { Cliente } from '../types/cliente'
import { actualizarExpediente, crearExpediente, type DatosExpediente } from '../services/expedientesService'
import { listarClientes } from '../services/clientesService'
import { documentoCliente, nombreCliente } from '../utils/clientes'
import { NOMBRES_ETAPA, NOMBRES_FUERO, NOMBRES_JURISDICCION, opciones } from '../utils/expedientes'
import { mensajeDeError } from '../utils/errores'

interface Props {
  abierto: boolean
  expediente: Expediente | null
  onCerrar: () => void
  onGuardado: (expediente: Expediente) => void
}

const soloNumeros = (valor: string) => valor.replace(/\D/g, '')

function hoy() {
  const fecha = new Date()
  const mes = String(fecha.getMonth() + 1).padStart(2, '0')
  const dia = String(fecha.getDate()).padStart(2, '0')
  return `${fecha.getFullYear()}-${mes}-${dia}`
}

function ExpedienteFormModal({ abierto, expediente, onCerrar, onGuardado }: Props) {
  const [form] = Form.useForm<DatosExpediente>()
  const etapa = Form.useWatch('etapa', form)
  const [clientes, setClientes] = useState<Cliente[]>([])
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const editando = expediente !== null

  useEffect(() => {
    if (!abierto) return
    listarClientes({ limit: 50 })
      .then((res) => setClientes(res.data))
      .catch(() => setError('No se pudieron cargar los clientes'))
  }, [abierto])

  useEffect(() => {
    if (!abierto) return
    setError(null)
    form.resetFields()
    if (expediente) {
      form.setFieldsValue({
        caratula: expediente.caratula,
        cliente: expediente.cliente._id,
        fuero: expediente.fuero,
        etapa: expediente.etapa,
        fechaInicio: expediente.fechaInicio.slice(0, 10),
        datosJudiciales: expediente.datosJudiciales,
      })
    } else {
      form.setFieldsValue({ etapa: 'extrajudicial', fechaInicio: hoy() })
    }
  }, [abierto, expediente, form])

  const opcionesClientes = clientes.map((cliente) => ({
    value: cliente._id,
    label: `${nombreCliente(cliente)} (${documentoCliente(cliente)})`,
  }))
  if (expediente && !clientes.some((cliente) => cliente._id === expediente.cliente._id)) {
    opcionesClientes.push({
      value: expediente.cliente._id,
      label: `${nombreCliente(expediente.cliente)} (${documentoCliente(expediente.cliente)})`,
    })
  }

  async function onFinish(valores: DatosExpediente) {
    setError(null)
    setGuardando(true)
    try {
      const guardado = expediente
        ? await actualizarExpediente(expediente._id, valores)
        : await crearExpediente(valores)
      onGuardado(guardado)
    } catch (err) {
      setError(mensajeDeError(err))
    } finally {
      setGuardando(false)
    }
  }

  return (
    <Modal
      title={editando ? 'Editar expediente' : 'Nuevo expediente'}
      open={abierto}
      onCancel={onCerrar}
      onOk={() => form.submit()}
      okText="Guardar"
      cancelText="Cancelar"
      confirmLoading={guardando}
      forceRender
    >
      {error && <Alert type="error" message={error} showIcon style={{ marginBottom: 16 }} />}

      <Form form={form} layout="vertical" onFinish={onFinish} validateTrigger="onBlur">
        <Form.Item label="Carátula" name="caratula" rules={[{ required: true, message: 'Ingresá la carátula' }]}>
          <Input placeholder="Actor c/ Demandado s/ Objeto" />
        </Form.Item>

        <Form.Item label="Cliente" name="cliente" rules={[{ required: true, message: 'Elegí el cliente' }]}>
          <Select
            showSearch
            optionFilterProp="label"
            placeholder="Buscá por nombre o documento"
            options={opcionesClientes}
          />
        </Form.Item>

        <Form.Item label="Fuero" name="fuero" rules={[{ required: true, message: 'Elegí el fuero' }]}>
          <Select options={opciones(NOMBRES_FUERO)} />
        </Form.Item>

        <Form.Item label="Etapa" name="etapa" rules={[{ required: true }]}>
          <Select options={opciones(NOMBRES_ETAPA)} />
        </Form.Item>

        <Form.Item label="Fecha de inicio" name="fechaInicio" rules={[{ required: true, message: 'Ingresá la fecha' }]}>
          <Input type="date" />
        </Form.Item>

        {etapa === 'judicial' && (
          <>
            <Form.Item
              label="Jurisdicción"
              name={['datosJudiciales', 'jurisdiccion']}
              rules={[{ required: true, message: 'Elegí la jurisdicción' }]}
            >
              <Select options={opciones(NOMBRES_JURISDICCION)} />
            </Form.Item>
            <Form.Item
              label="Número de expediente"
              name={['datosJudiciales', 'numero']}
              normalize={soloNumeros}
              rules={[{ required: true, message: 'Ingresá el número' }]}
            >
              <Input inputMode="numeric" />
            </Form.Item>
            <Form.Item
              label="Año"
              name={['datosJudiciales', 'anio']}
              rules={[{ required: true, message: 'Ingresá el año' }]}
            >
              <InputNumber min={1900} max={2100} style={{ width: '100%' }} />
            </Form.Item>
            <Form.Item
              label="Juzgado"
              name={['datosJudiciales', 'juzgado']}
              rules={[{ required: true, message: 'Ingresá el juzgado' }]}
            >
              <Input placeholder="Ej: Juzgado Nacional en lo Civil N° 12" />
            </Form.Item>
            <Form.Item label="Secretaría" name={['datosJudiciales', 'secretaria']}>
              <Input />
            </Form.Item>
          </>
        )}
      </Form>
    </Modal>
  )
}

export default ExpedienteFormModal