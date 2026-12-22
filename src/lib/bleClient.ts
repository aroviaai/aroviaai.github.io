// Real Web Bluetooth GATT Client & Binary Frame Codec matching:
// - FitnessBand/firmware/nrf52840_zephyr/src/ble_arovia_svc.c
// - FitnessBand/firmware/include/fitness_band_packet.h
// - FitnessBand/src/fitness_band/ble_protocol.py

export const AROVIA_BLE_UUIDS = {
  service: 'aa550000-5a52-4f56-4941-42414e440001',
  frameNotify: 'aa550001-5a52-4f56-4941-42414e440001',
  controlWrite: 'aa550002-5a52-4f56-4941-42414e440001',
  statusReadNotify: 'aa550003-5a52-4f56-4941-42414e440001',
  batteryService: 0x180f,
  batteryLevel: 0x2a19,
} as const;

export const FB_PACKET_MAGIC = 0xaa55;
export const FB_PROTOCOL_VERSION = 1;

export type FbStreamId = 1 | 2 | 3 | 4; // 1=PPG, 2=IMU, 3=TEMP, 4=FSR

export interface DecodedFrame {
  magic: number;
  version: number;
  streamId: FbStreamId;
  seqNum: number;
  deviceTickUs: bigint;
  sampleCount: number;
  flags: number;
  crcValid: boolean;
  ppgSamples?: { green: number; red: number; ir: number }[];
  imuSamples?: { ax: number; ay: number; az: number; gx: number; gy: number; gz: number }[];
  tempSamplesC?: number[];
  fsrSamplesRaw?: number[];
}

export interface BleTelemetryPacket {
  vbatMv: number;
  socPct: number;
  tmp119C: number;
  sht45TempC: number;
  sht45RhPct: number;
  fsrMv: number;
  strapState: 'LOOSE' | 'OPTIMAL' | 'TIGHT';
  ppgMode: number;
  healthMask: number;
  busErrCount: number;
  fifoOvfCount: number;
}

/** CRC-16/CCITT-FALSE (poly 0x1021, init 0xFFFF) matching fitness_band_packet.h & ble_protocol.py */
export function crc16CcittFalse(bytes: Uint8Array): number {
  let crc = 0xffff;
  for (let i = 0; i < bytes.length; i++) {
    crc ^= bytes[i] << 8;
    for (let b = 0; b < 8; b++) {
      if ((crc & 0x8000) !== 0) {
        crc = ((crc << 1) ^ 0x1021) & 0xffff;
      } else {
        crc = (crc << 1) & 0xffff;
      }
    }
  }
  return crc;
}

export function encodeReplayCmd(startSeq: number): Uint8Array {
  const s = startSeq & 0xffff;
  return new Uint8Array([0x01, s & 0xff, (s >> 8) & 0xff]);
}

export function encodeHapticCmd(waveformId: number): Uint8Array {
  return new Uint8Array([0x02, waveformId & 0xff]);
}

export function encodePpgModeCmd(modeEnum: 0 | 1 | 2): Uint8Array {
  return new Uint8Array([0x03, modeEnum & 0xff]);
}

export function decodeSensorFrame(raw: Uint8Array): DecodedFrame | null {
  if (raw.byteLength < 18) return null; // 16B header + 2B CRC minimum
  const dv = new DataView(raw.buffer, raw.byteOffset, raw.byteLength);
  const magic = dv.getUint16(0, true);
  if (magic !== FB_PACKET_MAGIC) return null;

  const version = dv.getUint8(2);
  const streamId = dv.getUint8(3) as FbStreamId;
  const seqNum = dv.getUint16(4, true);
  const lo = BigInt(dv.getUint32(6, true));
  const hi = BigInt(dv.getUint32(10, true));
  const deviceTickUs = lo | (hi << 32n);
  const sampleCount = dv.getUint8(14);
  const flags = dv.getUint8(15);

  const sampleSize = streamId === 1 || streamId === 2 ? 12 : 2;
  const expectedLen = 16 + sampleCount * sampleSize + 2;
  if (raw.byteLength < expectedLen) return null;

  const payloadEnd = 16 + sampleCount * sampleSize;
  const gotCrc = dv.getUint16(payloadEnd, true);
  const expectedCrc = crc16CcittFalse(raw.subarray(0, payloadEnd));

  const frame: DecodedFrame = {
    magic,
    version,
    streamId,
    seqNum,
    deviceTickUs,
    sampleCount,
    flags,
    crcValid: gotCrc === expectedCrc,
  };

  let off = 16;
  if (streamId === 1) {
    frame.ppgSamples = [];
    for (let i = 0; i < sampleCount; i++) {
      frame.ppgSamples.push({
        green: dv.getUint32(off, true),
        red: dv.getUint32(off + 4, true),
        ir: dv.getUint32(off + 8, true),
      });
      off += 12;
    }
  } else if (streamId === 2) {
    frame.imuSamples = [];
    for (let i = 0; i < sampleCount; i++) {
      frame.imuSamples.push({
        ax: dv.getInt16(off, true),
        ay: dv.getInt16(off + 2, true),
        az: dv.getInt16(off + 4, true),
        gx: dv.getInt16(off + 6, true),
        gy: dv.getInt16(off + 8, true),
        gz: dv.getInt16(off + 10, true),
      });
      off += 12;
    }
  } else if (streamId === 3) {
    frame.tempSamplesC = [];
    for (let i = 0; i < sampleCount; i++) {
      const lsb = dv.getInt16(off, true);
      frame.tempSamplesC.push(Number((lsb * 0.0078125).toFixed(3)));
      off += 2;
    }
  } else if (streamId === 4) {
    frame.fsrSamplesRaw = [];
    for (let i = 0; i < sampleCount; i++) {
      frame.fsrSamplesRaw.push(dv.getUint16(off, true));
      off += 2;
    }
  }

  return frame;
}

/** Encodes a valid wire-format packet for loopback testing & SIL cross-checks */
export function encodeTempFrame(seqNum: number, tickUs: bigint, tempsC: number[], flags = 0x06): Uint8Array {
  const buf = new Uint8Array(16 + tempsC.length * 2 + 2);
  const dv = new DataView(buf.buffer);
  dv.setUint16(0, FB_PACKET_MAGIC, true);
  dv.setUint8(2, FB_PROTOCOL_VERSION);
  dv.setUint8(3, 3); // FB_STREAM_TEMPERATURE
  dv.setUint16(4, seqNum & 0xffff, true);
  dv.setUint32(6, Number(tickUs & 0xffffffffn), true);
  dv.setUint32(10, Number((tickUs >> 32n) & 0xffffffffn), true);
  dv.setUint8(14, tempsC.length);
  dv.setUint8(15, flags);
  tempsC.forEach((c, i) => {
    dv.setInt16(16 + i * 2, Math.round(c / 0.0078125), true);
  });
  const crc = crc16CcittFalse(buf.subarray(0, 16 + tempsC.length * 2));
  dv.setUint16(16 + tempsC.length * 2, crc, true);
  return buf;
}

export function decodeTelemetryStatus(raw: Uint8Array): BleTelemetryPacket | null {
  if (raw.byteLength < 28) return null;
  const dv = new DataView(raw.buffer, raw.byteOffset, raw.byteLength);
  const strapIdx = dv.getUint8(16);
  return {
    vbatMv: dv.getUint16(0, true),
    socPct: dv.getUint8(2),
    tmp119C: Number((dv.getInt16(4, true) * 0.0078125).toFixed(2)),
    sht45TempC: Number((dv.getInt32(6, true) / 1000).toFixed(2)),
    sht45RhPct: Number((dv.getInt32(10, true) / 1000).toFixed(1)),
    fsrMv: dv.getUint16(14, true),
    strapState: strapIdx === 1 ? 'OPTIMAL' : strapIdx === 2 ? 'TIGHT' : 'LOOSE',
    ppgMode: dv.getUint8(17),
    healthMask: dv.getUint32(18, true),
    busErrCount: dv.getUint32(22, true),
    fifoOvfCount: dv.getUint16(26, true),
  };
}

export function isWebBluetoothAvailable(): boolean {
  if (typeof navigator === 'undefined') return false;
  return 'bluetooth' in navigator && typeof (navigator as Navigator & { bluetooth?: { requestDevice?: unknown } }).bluetooth?.requestDevice === 'function';
}

export interface BleLiveConnection {
  deviceName: string;
  disconnect: () => void;
  sendCommand: (cmd: Uint8Array) => Promise<void>;
}

interface MinimalBleCharacteristic {
  startNotifications: () => Promise<MinimalBleCharacteristic>;
  addEventListener: (ev: string, fn: (e: { target: { value?: DataView } }) => void) => void;
  writeValueWithoutResponse?: (data: Uint8Array) => Promise<void>;
  writeValue: (data: Uint8Array) => Promise<void>;
  readValue: () => Promise<DataView>;
}

interface MinimalBleDevice {
  name?: string;
  gatt?: {
    connected: boolean;
    disconnect: () => void;
    connect: () => Promise<{
      getPrimaryService: (uuid: string | number) => Promise<{
        getCharacteristic: (uuid: string | number) => Promise<MinimalBleCharacteristic>;
      }>;
    }>;
  };
}

export async function connectAroviaBleDevice(handlers: {
  onFrame?: (frame: DecodedFrame) => void;
  onStatus?: (status: BleTelemetryPacket) => void;
  onBattery?: (pct: number) => void;
}): Promise<{ ok: true; connection: BleLiveConnection } | { ok: false; reason: string }> {
  if (!isWebBluetoothAvailable()) {
    return { ok: false, reason: 'Web Bluetooth unavailable in this browser — using verified simulator.' };
  }
  try {
    const navBt = (navigator as unknown as {
      bluetooth: { requestDevice: (opts: unknown) => Promise<MinimalBleDevice> };
    }).bluetooth;
    const device = await navBt.requestDevice({
      filters: [{ services: [AROVIA_BLE_UUIDS.service] }],
      optionalServices: [AROVIA_BLE_UUIDS.batteryService],
    });
    if (!device.gatt) {
      return { ok: false, reason: 'Selected BLE device has no GATT server.' };
    }
    const server = await device.gatt.connect();
    const svc = await server.getPrimaryService(AROVIA_BLE_UUIDS.service);
    const frameChar = await svc.getCharacteristic(AROVIA_BLE_UUIDS.frameNotify);
    const ctrlChar = await svc.getCharacteristic(AROVIA_BLE_UUIDS.controlWrite);
    const statChar = await svc.getCharacteristic(AROVIA_BLE_UUIDS.statusReadNotify);

    await frameChar.startNotifications();
    frameChar.addEventListener('characteristicvaluechanged', (ev) => {
      const val = ev.target.value;
      if (!val) return;
      const decoded = decodeSensorFrame(new Uint8Array(val.buffer, val.byteOffset, val.byteLength));
      if (decoded && handlers.onFrame) handlers.onFrame(decoded);
    });

    const initialStat = await statChar.readValue();
    const parsedStat = decodeTelemetryStatus(new Uint8Array(initialStat.buffer, initialStat.byteOffset, initialStat.byteLength));
    if (parsedStat && handlers.onStatus) handlers.onStatus(parsedStat);

    try {
      const bas = await server.getPrimaryService(AROVIA_BLE_UUIDS.batteryService);
      const lvlChar = await bas.getCharacteristic(AROVIA_BLE_UUIDS.batteryLevel);
      const dv = await lvlChar.readValue();
      if (handlers.onBattery) handlers.onBattery(dv.getUint8(0));
    } catch {
      // Optional standard BAS service
    }

    return {
      ok: true,
      connection: {
        deviceName: device.name || 'Arovia Band',
        disconnect: () => {
          if (device.gatt?.connected) device.gatt.disconnect();
        },
        sendCommand: async (cmd: Uint8Array) => {
          if (ctrlChar.writeValueWithoutResponse) {
            await ctrlChar.writeValueWithoutResponse(cmd);
          } else {
            await ctrlChar.writeValue(cmd);
          }
        },
      },
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Connection cancelled or device not found.';
    return { ok: false, reason: msg };
  }
}
