import { personName, type Person } from "@/lib/crm";
import { Field } from "./action-form";

export function OwnerField({
  people,
  defaultValue,
}: {
  people: Person[];
  defaultValue: string | null;
}) {
  return (
    <Field label="Owner">
      <select name="owner_id" className="field" defaultValue={defaultValue ?? ""}>
        <option value="">Unassigned</option>
        {people.map((person) => (
          <option key={person.id} value={person.id}>
            {personName(person)}
          </option>
        ))}
      </select>
    </Field>
  );
}
