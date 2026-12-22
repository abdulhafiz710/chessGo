import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  worker: { format: "es" }, // bot dvigateli module worker sifatida yig'iladi
  plugins: [react()]
});
