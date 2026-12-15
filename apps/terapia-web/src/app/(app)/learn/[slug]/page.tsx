import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import LessonReader from '../../../../views/LessonReader'
import { LESSONS, lessonBySlug } from '../../../../lib/content'

export const dynamicParams = false

export function generateStaticParams() {
  return LESSONS.map((l) => ({ slug: l.slug }))
}

export function generateMetadata({ params }: { params: { slug: string } }): Metadata {
  const lesson = lessonBySlug(params.slug)
  return { title: lesson ? lesson.title : 'Lesson' }
}

export default function Page({ params }: { params: { slug: string } }) {
  if (!lessonBySlug(params.slug)) notFound()
  return <LessonReader slug={params.slug} />
}
