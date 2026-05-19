"use client";

import { useCallback, useRef, useState } from "react";

export type DicomValidationResult = {
  valid: boolean;
  errors: string[];
  warnings: string[];
  info: Record<string, string>;
};

let wasmModule: any = null;
let wasmLoading = false;
let wasmCallbacks: Array<(m: any) => void> = [];

async function loadWasmModule() {
  if (wasmModule) return wasmModule;
  if (wasmLoading) {
    return new Promise<any>((resolve) => wasmCallbacks.push(resolve));
  }
  wasmLoading = true;

  try {
    // Dynamic import of the wasm-bindgen generated JS wrapper
    // webpackIgnore prevents Next.js from trying to bundle this external script
    const wasm = await import(/* webpackIgnore: true */ "/wasm/gidaai_dicom_validator.js");
    await wasm.default();
    wasmModule = wasm;
    wasmCallbacks.forEach((cb) => cb(wasm));
    wasmCallbacks = [];
    return wasm;
  } catch (err) {
    console.error("Failed to load DICOM WASM validator:", err);
    wasmLoading = false;
    throw err;
  }
}

export function useDicomValidator() {
  const [validating, setValidating] = useState(false);
  const [lastResult, setLastResult] = useState<DicomValidationResult | null>(null);
  const abortRef = useRef(false);

  const validate = useCallback(async (file: File): Promise<DicomValidationResult> => {
    abortRef.current = false;
    setValidating(true);
    setLastResult(null);

    try {
      const wasm = await loadWasmModule();
      if (abortRef.current) throw new Error("Validation aborted");

      const arrayBuffer = await file.arrayBuffer();
      const bytes = new Uint8Array(arrayBuffer);

      // Call the Rust-exported function
      const jsonStr = wasm.validate_dicom_header(bytes) as string;
      const raw = JSON.parse(jsonStr);

      const result: DicomValidationResult = {
        valid: raw.valid,
        errors: raw.errors || [],
        warnings: raw.warnings || [],
        info: raw.info || {},
      };

      setLastResult(result);
      return result;
    } catch (err) {
      const fallback: DicomValidationResult = {
        valid: false,
        errors: [err instanceof Error ? err.message : "Validation failed"],
        warnings: [],
        info: {},
      };
      setLastResult(fallback);
      return fallback;
    } finally {
      setValidating(false);
    }
  }, []);

  const abort = useCallback(() => {
    abortRef.current = true;
  }, []);

  return { validate, abort, validating, lastResult };
}
