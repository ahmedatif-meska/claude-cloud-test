"use client";

import { useState, useTransition } from "react";
import { updateUser } from "@/app/actions/admin";
import { formatDate, personName, type Profile } from "@/lib/crm";

export function UsersTable({ users, viewerId }: { users: Profile[]; viewerId: string }) {
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();

  function change(user: Profile, next: Parameters<typeof updateUser>[1]) {
    startTransition(async () => {
      const result = await updateUser(user.id, next);
      setError(result.error);
    });
  }

  return (
    <>
      {error && (
        <p role="alert" className="mb-3 text-sm text-red-700">
          {error}
        </p>
      )}
      <div className="panel overflow-x-auto">
        <table className="w-full min-w-[40rem] text-sm">
          <thead className="border-b border-line">
            <tr>
              <th className="th">User</th>
              <th className="th">Joined</th>
              <th className="th">Role</th>
              <th className="th">Access</th>
              <th className="th">
                <span className="sr-only">Change access</span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {users.map((user) => {
              const isYou = user.id === viewerId;
              return (
                <tr key={user.id}>
                  <td className="td">
                    <span className="block font-medium text-navy" dir="auto">
                      {personName(user)}
                      {isYou && <span className="font-normal text-muted"> (you)</span>}
                    </span>
                    <span className="block text-muted">{user.email}</span>
                  </td>
                  <td className="td whitespace-nowrap text-muted">{formatDate(user.created_at)}</td>
                  <td className="td">
                    <select
                      aria-label={`Role of ${personName(user)}`}
                      className="field w-28"
                      value={user.role}
                      disabled={pending || isYou}
                      onChange={(event) =>
                        change(user, { role: event.target.value as Profile["role"] })
                      }
                    >
                      <option value="user">User</option>
                      <option value="admin">Admin</option>
                    </select>
                  </td>
                  <td className="td">{user.is_active ? "Active" : "No access"}</td>
                  <td className="td text-right">
                    {!isYou && (
                      <button
                        className={`btn ${user.is_active ? "btn-quiet" : "btn-primary"}`}
                        disabled={pending}
                        onClick={() => change(user, { is_active: !user.is_active })}
                      >
                        {user.is_active ? "Remove access" : "Give access"}
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}
