import { FieldLoader } from "@/components/FieldLoader";
import { LostSignal } from "@/components/LostSignal";

export default function NotFound() {
  return (
    <>
      <FieldLoader />
      <main id="main" className="lost">
        <h1>Signal <em>lost.</em></h1>
        <p>There is no page at this address. It may have moved, or never existed.</p>
        <LostSignal />
      </main>
    </>
  );
}
