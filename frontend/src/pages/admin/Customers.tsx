
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Users, Search, RefreshCw } from "lucide-react";

import { getUsers } from "../../api/user.api";
import { getErrorMessage } from "../../api/client";
import { formatDate, shortId } from "../../utils/format";
import Pagination from "../../components/Pagination";

export default function Customers() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");

  const limit = 10;

  const usersQuery = useQuery({
    queryKey: ["users", "admin", page, limit],
    queryFn: () => getUsers(page, limit),
  });

  const users = usersQuery.data?.users ?? [];

  const filteredUsers = users.filter((user) =>
    `${user.name} ${user.email} ${user.role}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  return (
    <div>
      <div className="flex flex-wrap justify-between items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">
            Customer Management
          </h1>

          <p className="text-slate-500 mt-2">
            View registered customer and administrator accounts.
          </p>
        </div>

        <button
          onClick={() => void usersQuery.refetch()}
          className="flex items-center gap-2 border bg-white rounded-lg px-4 py-2"
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      <div className="grid sm:grid-cols-3 gap-5 mt-6">
        {[
          ["Users on page", users.length],
          [
            "Customers on page",
            users.filter((user) => user.role === "CUSTOMER").length,
          ],
          [
            "Admins on page",
            users.filter((user) => user.role === "ADMIN").length,
          ],
        ].map(([label, value]) => (
          <div
            key={label}
            className="bg-white border border-slate-200 rounded-xl p-5"
          >
            <p className="text-sm text-slate-500">{label}</p>
            <p className="text-3xl font-bold mt-3">{value}</p>
          </div>
        ))}
      </div>

      <div className="relative max-w-md mt-6">
        <Search
          size={18}
          className="absolute left-3 top-3 text-slate-400"
        />

        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search users on this page..."
          className="w-full bg-white border border-slate-200 rounded-lg pl-10 pr-4 py-2.5"
        />
      </div>

      {usersQuery.isPending && (
        <p className="mt-6 text-slate-500">Loading users...</p>
      )}

      {usersQuery.isError && (
        <p className="mt-6 text-red-600">
          {getErrorMessage(usersQuery.error)}
        </p>
      )}

      <div className="bg-white border border-slate-200 rounded-xl mt-6 overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 text-slate-500">
            <tr>
              {["User", "User ID", "Role", "Status", "Registered"].map(
                (heading) => (
                  <th key={heading} className="p-4 font-medium">
                    {heading}
                  </th>
                )
              )}
            </tr>
          </thead>

          <tbody>
            {filteredUsers.map((user) => (
              <tr key={user.id} className="border-t border-slate-100">
                <td className="p-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-indigo-100 text-indigo-700 rounded-full flex items-center justify-center font-semibold">
                      {user.name.charAt(0).toUpperCase()}
                    </div>

                    <div>
                      <p className="font-semibold">{user.name}</p>
                      <p className="text-xs text-slate-500 mt-1">
                        {user.email}
                      </p>
                    </div>
                  </div>
                </td>

                <td className="p-4 text-slate-500">
                  {shortId(user.id)}
                </td>

                <td className="p-4">
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-semibold ${
                      user.role === "ADMIN"
                        ? "bg-indigo-100 text-indigo-700"
                        : "bg-slate-100 text-slate-700"
                    }`}
                  >
                    {user.role}
                  </span>
                </td>

                <td className="p-4">
                  <span
                    className={
                      user.is_active
                        ? "text-emerald-600"
                        : "text-red-600"
                    }
                  >
                    {user.is_active ? "Active" : "Inactive"}
                  </span>
                </td>

                <td className="p-4 text-slate-500">
                  {formatDate(user.created_at)}
                </td>
              </tr>
            ))}

            {usersQuery.isSuccess && filteredUsers.length === 0 && (
              <tr>
                <td colSpan={5} className="p-10 text-center text-slate-500">
                  <Users size={32} className="mx-auto mb-3 text-slate-300" />
                  No matching users.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <Pagination
        page={page}
        hasNext={users.length === limit}
        onPageChange={setPage}
        loading={usersQuery.isFetching}
      />
    </div>
  );
}
