// '/': the landing, rendered on the server (markup and FAQ JSON-LD in the first HTML).
// The same client shell serves every app route (app/[...slug]/page.tsx, ADR-018).
import { AppShell } from './components/shell/AppShell'

export default function Page() {
  return <AppShell />
}
