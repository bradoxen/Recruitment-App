import { Users, Briefcase, TrendingUp, CheckCircle, Clock, FileWarning } from 'lucide-react'
import { Card } from '@/components/ui/card'

interface Stat {
  label: string
  value: string | number
  sub: string
  icon: React.ElementType
  color: string
}

interface StatsCardsProps {
  stats: {
    totalCandidates: number
    openJobs: number
    activeApplications: number
    placementsThisMonth: number
    pendingReview: number
    awaitingReply: number
    interviewsThisWeek: number
    docsExpiringSoon: number
  }
}

export function StatsCards({ stats }: StatsCardsProps) {
  const cards: Stat[] = [
    {
      label: 'Candidates',
      value: stats.totalCandidates,
      sub: 'total in system',
      icon: Users,
      color: 'var(--brand-info)',
    },
    {
      label: 'Open Jobs',
      value: stats.openJobs,
      sub: 'active positions',
      icon: Briefcase,
      color: 'var(--brand-accent)',
    },
    {
      label: 'Applications',
      value: stats.activeApplications,
      sub: 'in pipeline',
      icon: TrendingUp,
      color: '#8b5cf6',
    },
    {
      label: 'Placements',
      value: stats.placementsThisMonth,
      sub: 'this month',
      icon: CheckCircle,
      color: 'var(--brand-success)',
    },
  ]

  const actionCards: Stat[] = [
    {
      label: 'Pending Review',
      value: stats.pendingReview,
      sub: 'candidates need review',
      icon: Users,
      color: 'var(--brand-warning)',
    },
    {
      label: 'Awaiting Reply',
      value: stats.awaitingReply,
      sub: 'follow-ups > 48h',
      icon: Clock,
      color: 'var(--brand-warning)',
    },
    {
      label: 'Interviews',
      value: stats.interviewsThisWeek,
      sub: 'scheduled this week',
      icon: Briefcase,
      color: 'var(--brand-info)',
    },
    {
      label: 'Docs Expiring',
      value: stats.docsExpiringSoon,
      sub: 'within 30 days',
      icon: FileWarning,
      color: 'var(--brand-danger)',
    },
  ]

  return (
    <div className="space-y-4">
      {/* Primary stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {cards.map((card) => {
          const Icon = card.icon
          return (
            <Card key={card.label} className="p-5 border" style={{ borderColor: 'var(--brand-border)' }}>
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm" style={{ color: 'var(--brand-text-muted)' }}>
                    {card.label}
                  </p>
                  <p className="text-2xl font-bold mt-1" style={{ color: 'var(--brand-text-primary)' }}>
                    {card.value}
                  </p>
                  <p className="text-xs mt-0.5" style={{ color: 'var(--brand-text-muted)' }}>
                    {card.sub}
                  </p>
                </div>
                <div
                  className="w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0"
                  style={{ backgroundColor: `${card.color}18` }}
                >
                  <Icon size={20} style={{ color: card.color }} />
                </div>
              </div>
            </Card>
          )
        })}
      </div>

      {/* Action needed cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {actionCards.map((card) => {
          const Icon = card.icon
          const isUrgent = Number(card.value) > 0
          return (
            <Card
              key={card.label}
              className="p-4 border cursor-pointer hover:shadow-sm transition-shadow"
              style={{ borderColor: isUrgent ? card.color : 'var(--brand-border)' }}
            >
              <div className="flex items-center gap-3">
                <div
                  className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0"
                  style={{ backgroundColor: `${card.color}18` }}
                >
                  <Icon size={16} style={{ color: card.color }} />
                </div>
                <div>
                  <p
                    className="text-xl font-bold leading-tight"
                    style={{ color: isUrgent ? card.color : 'var(--brand-text-primary)' }}
                  >
                    {card.value}
                  </p>
                  <p className="text-xs" style={{ color: 'var(--brand-text-muted)' }}>
                    {card.sub}
                  </p>
                </div>
              </div>
            </Card>
          )
        })}
      </div>
    </div>
  )
}
