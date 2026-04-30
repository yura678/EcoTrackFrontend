export interface InvitationPreview {
  readonly email: string
  readonly enterpriseName: string
  readonly roleName: string
  readonly roleDisplayName: string | null
  readonly expiresAt: Date
}
