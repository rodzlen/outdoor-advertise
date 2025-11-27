'use client'

import React from 'react'
import { useEditor, EditorContent } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import Typography from '@tiptap/extension-typography'
import TextAlign from '@tiptap/extension-text-align'
import OrderedList from '@tiptap/extension-ordered-list'
import BulletList from '@tiptap/extension-bullet-list'
import ListItem from '@tiptap/extension-list-item'
import { cn } from '@/lib/utils'
import type { TermsViewerProps } from '@/types/entities/terms'

export function TermsViewer({ content, className }: TermsViewerProps) {
  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        bulletList: false,
        orderedList: false,
        listItem: false,
      }),
      Typography,
      TextAlign.configure({
        types: ['heading', 'paragraph'],
      }),
      OrderedList.configure({
        HTMLAttributes: {
          class: 'terms-ordered-list',
        },
      }),
      BulletList.configure({
        HTMLAttributes: {
          class: 'terms-bullet-list',
        },
      }),
      ListItem,
    ],
    content: (() => {
      try {
        return JSON.parse(content)
      } catch {
        // content가 JSON이 아닌 경우 (예: 기존 HTML 문자열)
        return content
      }
    })(),
    editable: false,
    immediatelyRender: false,
    editorProps: {
      attributes: {
        class: 'prose max-w-none focus:outline-none'
      }
    }
  })

  // content가 변경될 때마다 에디터 content 업데이트
  React.useEffect(() => {
    if (editor) {
      try {
        const parsedContent = JSON.parse(content)
        editor.commands.setContent(parsedContent)
      } catch {
        // content가 JSON이 아닌 경우
        editor.commands.setContent(content)
      }
    }
  }, [editor, content])

  if (!editor) {
    return <div>약관을 불러오는 중...</div>
  }

  return (
    <div className={cn("terms-viewer", className)}>
      <EditorContent editor={editor} />

      <style jsx global>{`
        .terms-viewer .ProseMirror {
          outline: none;
        }
        
        .terms-ordered-list {
          list-style-type: decimal;
          margin-left: 1.5rem;
          padding-left: 0.5rem;
        }
        
        .terms-bullet-list {
          list-style-type: disc;
          margin-left: 1.5rem;
          padding-left: 0.5rem;
        }
        
        .terms-ordered-list li,
        .terms-bullet-list li {
          margin: 0.5rem 0;
          line-height: 1.7;
        }

        .terms-viewer .ProseMirror h1 {
          font-size: 1.5rem;
          font-weight: 700;
          margin: 2rem 0 1rem 0;
          color: #1f2937;
          border-bottom: 2px solid #e5e7eb;
          padding-bottom: 0.5rem;
        }

        .terms-viewer .ProseMirror h2 {
          font-size: 1.25rem;
          font-weight: 600;
          margin: 1.5rem 0 0.75rem 0;
          color: #374151;
        }

        .terms-viewer .ProseMirror h3 {
          font-size: 1.125rem;
          font-weight: 600;
          margin: 1.25rem 0 0.5rem 0;
          color: #4b5563;
        }

        .terms-viewer .ProseMirror p {
          margin: 0.75rem 0;
          line-height: 1.7;
          color: #374151;
        }

        .terms-viewer .ProseMirror strong {
          font-weight: 600;
          color: #1f2937;
        }

        .terms-viewer .ProseMirror em {
          font-style: italic;
          color: #4b5563;
        }
      `}</style>
    </div>
  )
}