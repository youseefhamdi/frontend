declare module "*/gidaai_dicom_validator.js" {
  export default function init(input?: RequestInfo | URL | Response | BufferSource | WebAssembly.Module): Promise<void>;
  export function validate_dicom_header(bytes: Uint8Array): string;
}

// Also support the absolute public path variant used at runtime
declare module "/wasm/gidaai_dicom_validator.js" {
  export default function init(input?: RequestInfo | URL | Response | BufferSource | WebAssembly.Module): Promise<void>;
  export function validate_dicom_header(bytes: Uint8Array): string;
}
