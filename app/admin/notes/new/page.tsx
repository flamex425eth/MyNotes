import NoteForm from '@/components/admin/NoteForm'

export default function NewNotePage() {
  return (
    <main className="ml-64 p-8">
      <h2 className="text-2xl font-bold mb-6">Новая заметка</h2>
      <NoteForm mode="create" />
    </main>
  )
}