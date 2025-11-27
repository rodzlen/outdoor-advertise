'use client'

import React from 'react'
import { useEditor, EditorContent } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import Typography from '@tiptap/extension-typography'
import TextAlign from '@tiptap/extension-text-align'
import OrderedList from '@tiptap/extension-ordered-list'
import BulletList from '@tiptap/extension-bullet-list'
import ListItem from '@tiptap/extension-list-item'
import { Button } from '@/components/ui/button'
import { 
  Bold, 
  Italic, 
  List, 
  ListOrdered, 
  Heading1, 
  Heading2, 
  Heading3,
  AlignLeft,
  AlignCenter,
  AlignRight
} from 'lucide-react'
import type { TermsEditorProps } from '@/types/entities/terms'

export function TermsEditor({ 
  content = '', 
  onChange, 
  editable = true,
  placeholder = '이용약관을 작성해주세요...'
}: TermsEditorProps) {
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
    content,
    editable,
    immediatelyRender: false,
    onUpdate: ({ editor }) => {
      const json = editor.getJSON()
      onChange(JSON.stringify(json))
    },
    editorProps: {
      attributes: {
        class: 'prose max-w-none focus:outline-none min-h-[400px] p-4 border rounded-md'
      }
    }
  })

  if (!editor) {
    return <div>에디터를 불러오는 중...</div>
  }

  return (
    <div className="border rounded-lg bg-white">
      {editable && (
        <div className="border-b p-3 flex flex-wrap items-center gap-2 bg-gray-50">
          {/* 제목 스타일 */}
          <div className="flex gap-1">
            <Button
              variant="ghost"
              size="sm"
              className={editor.isActive('heading', { level: 1 }) ? 'bg-blue-100 text-blue-700 border border-blue-200' : ''}
              onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}
            >
              <Heading1 className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className={editor.isActive('heading', { level: 2 }) ? 'bg-blue-100 text-blue-700 border border-blue-200' : ''}
              onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
            >
              <Heading2 className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className={editor.isActive('heading', { level: 3 }) ? 'bg-blue-100 text-blue-700 border border-blue-200' : ''}
              onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
            >
              <Heading3 className="h-4 w-4" />
            </Button>
          </div>

          <div className="w-px h-6 bg-gray-300" />

          {/* 텍스트 스타일 */}
          <div className="flex gap-1">
            <Button
              variant="ghost"
              size="sm"
              className={editor.isActive('bold') ? 'bg-blue-100 text-blue-700 border border-blue-200' : ''}
              onClick={() => editor.chain().focus().toggleBold().run()}
            >
              <Bold className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className={editor.isActive('italic') ? 'bg-blue-100 text-blue-700 border border-blue-200' : ''}
              onClick={() => editor.chain().focus().toggleItalic().run()}
            >
              <Italic className="h-4 w-4" />
            </Button>
          </div>

          <div className="w-px h-6 bg-gray-300" />

          {/* 리스트 */}
          <div className="flex gap-1">
            <Button
              variant="ghost"
              size="sm"
              className={editor.isActive('bulletList') ? 'bg-blue-100 text-blue-700 border border-blue-200' : ''}
              onClick={() => editor.chain().focus().toggleBulletList().run()}
            >
              <List className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className={editor.isActive('orderedList') ? 'bg-blue-100 text-blue-700 border border-blue-200' : ''}
              onClick={() => editor.chain().focus().toggleOrderedList().run()}
            >
              <ListOrdered className="h-4 w-4" />
            </Button>
          </div>

          <div className="w-px h-6 bg-gray-300" />

          {/* 정렬 */}
          <div className="flex gap-1">
            <Button
              variant="ghost"
              size="sm"
              className={editor.isActive({ textAlign: 'left' }) ? 'bg-blue-100 text-blue-700 border border-blue-200' : ''}
              onClick={() => editor.chain().focus().setTextAlign('left').run()}
            >
              <AlignLeft className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className={editor.isActive({ textAlign: 'center' }) ? 'bg-blue-100 text-blue-700 border border-blue-200' : ''}
              onClick={() => editor.chain().focus().setTextAlign('center').run()}
            >
              <AlignCenter className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className={editor.isActive({ textAlign: 'right' }) ? 'bg-blue-100 text-blue-700 border border-blue-200' : ''}
              onClick={() => editor.chain().focus().setTextAlign('right').run()}
            >
              <AlignRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}
      
      <EditorContent 
        editor={editor} 
        className={editable ? '' : 'p-4'}
      />

      <style jsx global>{`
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
          line-height: 1.6;
        }

        .ProseMirror h1 {
          font-size: 1.5rem;
          font-weight: 700;
          margin: 1.5rem 0 1rem 0;
          color: #1f2937;
        }

        .ProseMirror h2 {
          font-size: 1.25rem;
          font-weight: 600;
          margin: 1.25rem 0 0.75rem 0;
          color: #374151;
        }

        .ProseMirror h3 {
          font-size: 1.125rem;
          font-weight: 600;
          margin: 1rem 0 0.5rem 0;
          color: #4b5563;
        }

        .ProseMirror p {
          margin: 0.5rem 0;
          line-height: 1.6;
        }
      `}</style>
    </div>
  )
}