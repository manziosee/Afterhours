import type { Metadata } from 'next'
import { IssueEditorPage } from '../editor-page'

export const metadata: Metadata = { title: 'New newsletter' }

export default function NewIssuePage() {
  return <IssueEditorPage />
}
