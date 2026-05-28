'use client'

import Link from 'next/link'
import { MoreHorizontal, Globe, Phone, Mail } from 'lucide-react'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import type { Client } from '@/lib/types/database'

interface Props {
  clients: Client[]
}

export function ClientTable({ clients }: Props) {
  if (clients.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <p className="text-lg font-medium" style={{ color: 'var(--brand-text-primary)' }}>No clients found</p>
        <p className="text-sm mt-1" style={{ color: 'var(--brand-text-muted)' }}>
          Add your first client to get started.
        </p>
      </div>
    )
  }

  return (
    <div className="overflow-x-auto rounded-xl border" style={{ borderColor: 'var(--brand-border)' }}>
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b text-left" style={{ borderColor: 'var(--brand-border)', backgroundColor: 'var(--brand-bg)' }}>
            <th className="px-4 py-3 font-medium" style={{ color: 'var(--brand-text-muted)' }}>Company</th>
            <th className="px-4 py-3 font-medium hidden md:table-cell" style={{ color: 'var(--brand-text-muted)' }}>Industry</th>
            <th className="px-4 py-3 font-medium hidden lg:table-cell" style={{ color: 'var(--brand-text-muted)' }}>Location</th>
            <th className="px-4 py-3 font-medium hidden md:table-cell" style={{ color: 'var(--brand-text-muted)' }}>Primary Contact</th>
            <th className="px-4 py-3 w-10" />
          </tr>
        </thead>
        <tbody>
          {clients.map((client) => (
            <tr
              key={client.id}
              className="border-b last:border-0 hover:bg-slate-50 transition-colors"
              style={{ borderColor: 'var(--brand-border)' }}
            >
              {/* Company */}
              <td className="px-4 py-3">
                <Link href={`/clients/${client.id}`} className="group">
                  <p className="font-medium group-hover:underline" style={{ color: 'var(--brand-text-primary)' }}>
                    {client.company_name}
                  </p>
                  {client.website && (
                    <a
                      href={client.website}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      className="flex items-center gap-1 text-xs mt-0.5 hover:underline"
                      style={{ color: 'var(--brand-text-muted)' }}
                    >
                      <Globe size={10} /> {client.website.replace(/^https?:\/\//, '')}
                    </a>
                  )}
                </Link>
              </td>

              {/* Industry */}
              <td className="px-4 py-3 hidden md:table-cell">
                <span className="text-sm" style={{ color: 'var(--brand-text-muted)' }}>
                  {client.industry ?? '—'}
                </span>
              </td>

              {/* Location */}
              <td className="px-4 py-3 hidden lg:table-cell">
                <span className="text-sm" style={{ color: 'var(--brand-text-muted)' }}>
                  {[client.city, client.country].filter(Boolean).join(', ') || '—'}
                </span>
              </td>

              {/* Primary contact */}
              <td className="px-4 py-3 hidden md:table-cell">
                {client.primary_contact_name ? (
                  <div>
                    <p className="text-sm" style={{ color: 'var(--brand-text-primary)' }}>{client.primary_contact_name}</p>
                    <div className="flex items-center gap-3 mt-0.5">
                      {client.primary_contact_email && (
                        <a href={`mailto:${client.primary_contact_email}`} className="flex items-center gap-1 text-xs hover:underline" style={{ color: 'var(--brand-text-muted)' }}>
                          <Mail size={10} /> {client.primary_contact_email}
                        </a>
                      )}
                      {client.primary_contact_phone && (
                        <span className="flex items-center gap-1 text-xs" style={{ color: 'var(--brand-text-muted)' }}>
                          <Phone size={10} /> {client.primary_contact_phone}
                        </span>
                      )}
                    </div>
                  </div>
                ) : (
                  <span style={{ color: 'var(--brand-text-muted)' }}>—</span>
                )}
              </td>

              {/* Actions */}
              <td className="px-4 py-3">
                <DropdownMenu>
                  <DropdownMenuTrigger className="p-1 rounded hover:bg-slate-100 transition-colors outline-none cursor-pointer">
                    <MoreHorizontal size={16} style={{ color: 'var(--brand-text-muted)' }} />
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem>
                      <Link href={`/clients/${client.id}`} className="w-full">View client</Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem>
                      <Link href={`/clients/${client.id}?tab=jobs`} className="w-full">Jobs</Link>
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
