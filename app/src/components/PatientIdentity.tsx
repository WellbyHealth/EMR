import { Avatar } from "@/components/ui";
import type { Patient } from "@/lib/types";

/** Photo, name, then one line of age, sex and phone. The chart and the visit open on the same block, in the same place. */
export function PatientIdentity({ p }: { p: Patient }) {
  return (
    <div className="pt-id">
      <Avatar name={p.name} patient={p} size="lg" />
      <div className="pt-who">
        <h1>{p.name}</h1>
        <div className="pt-demo">{p.pet ? `${p.pet.species} · ${p.pet.breed} · ${p.age}y · ${p.pet.weightLb} lb · Owner ${p.pet.owner}` : `${p.age} · ${p.sex === "F" ? "Female" : p.sex === "M" ? "Male" : p.sex} · ${p.phone}`}</div>
      </div>
    </div>
  );
}
