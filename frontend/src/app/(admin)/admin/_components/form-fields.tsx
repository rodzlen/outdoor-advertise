'use client'

import React, { useState, useRef } from 'react'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { Upload, X, Image as ImageIcon } from 'lucide-react'

interface FieldProps {
  label: string
  name: string
  required?: boolean
  error?: string
  hint?: string
  className?: string
}

interface TextFieldProps extends FieldProps {
  type?: 'text' | 'email' | 'password' | 'number' | 'tel' | 'url'
  placeholder?: string
  value?: string
  onChange?: (value: string) => void
  disabled?: boolean
}

export function TextField({
  label,
  name,
  type = 'text',
  placeholder,
  value = '',
  onChange,
  required,
  error,
  hint,
  disabled,
  className,
}: TextFieldProps) {
  const handleWheel = (e: React.WheelEvent<HTMLInputElement>) => {
    // type="number"일 때 스크롤로 값이 변경되는 것을 방지
    if (type === 'number') {
      e.currentTarget.blur()
    }
  }

  return (
    <div className={cn('space-y-2', className)}>
      <Label htmlFor={name} className="text-sm font-medium">
        {label}
        {required && <span className="ml-1 text-red-500">*</span>}
      </Label>
      <Input
        id={name}
        name={name}
        type={type}
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange?.(e.target.value)}
        disabled={disabled}
        onWheel={handleWheel}
        className={cn(error && 'border-red-500 focus:border-red-500 focus:ring-red-500')}
      />
      {hint && !error && <p className="text-sm text-gray-500">{hint}</p>}
      {error && <p className="text-sm text-red-500">{error}</p>}
    </div>
  )
}

interface TextAreaFieldProps extends FieldProps {
  placeholder?: string
  value?: string
  onChange?: (value: string) => void
  rows?: number
  disabled?: boolean
  maxLength?: number
}

export function TextAreaField({
  label,
  name,
  placeholder,
  value = '',
  onChange,
  rows = 4,
  required,
  error,
  hint,
  disabled,
  maxLength,
  className,
}: TextAreaFieldProps) {
  return (
    <div className={cn('space-y-2', className)}>
      <div className="flex items-center justify-between">
        <Label htmlFor={name} className="text-sm font-medium">
          {label}
          {required && <span className="ml-1 text-red-500">*</span>}
        </Label>
        {maxLength && (
          <span className="text-sm text-gray-500">
            {value.length}/{maxLength}
          </span>
        )}
      </div>
      <Textarea
        id={name}
        name={name}
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange?.(e.target.value)}
        rows={rows}
        disabled={disabled}
        maxLength={maxLength}
        className={cn(error && 'border-red-500 focus:border-red-500 focus:ring-red-500')}
      />
      {hint && !error && <p className="text-sm text-gray-500">{hint}</p>}
      {error && <p className="text-sm text-red-500">{error}</p>}
    </div>
  )
}

interface SelectFieldProps extends FieldProps {
  options: { value: string; label: string }[]
  placeholder?: string
  value?: string
  onChange?: (value: string) => void
  disabled?: boolean
}

export function SelectField({
  label,
  name,
  options,
  placeholder = '선택하세요',
  value,
  onChange,
  required,
  error,
  hint,
  disabled,
  className,
}: SelectFieldProps) {
  return (
    <div className={cn('space-y-2', className)}>
      <Label htmlFor={name} className="text-sm font-medium">
        {label}
        {required && <span className="ml-1 text-red-500">*</span>}
      </Label>
      <Select value={value} onValueChange={onChange} disabled={disabled}>
        <SelectTrigger
          id={name}
          className={cn(error && 'border-red-500 focus:border-red-500 focus:ring-red-500')}
        >
          <SelectValue placeholder={placeholder} />
        </SelectTrigger>
        <SelectContent>
          {options.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {hint && !error && <p className="text-sm text-gray-500">{hint}</p>}
      {error && <p className="text-sm text-red-500">{error}</p>}
    </div>
  )
}

interface FileUploadFieldProps extends FieldProps {
  accept?: string
  multiple?: boolean
  maxSize?: number // in MB
  maxFiles?: number // 최대 파일 개수
  currentTotal?: number // 기존 이미지 개수
  value?: File[]
  onChange?: (files: File[]) => void
  preview?: boolean
}

export function FileUploadField({
  label,
  name,
  accept,
  multiple = false,
  maxSize = 10,
  maxFiles,
  currentTotal = 0,
  value = [],
  onChange,
  required,
  error,
  hint,
  preview = true,
  className,
}: FileUploadFieldProps) {
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [dragActive, setDragActive] = useState(false)

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true)
    } else if (e.type === 'dragleave') {
      setDragActive(false)
    }
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setDragActive(false)

    const files = Array.from(e.dataTransfer.files)
    handleFiles(files)
  }

  const handleFiles = (files: File[]) => {
    const validFiles = files.filter((file) => {
      if (maxSize && file.size > maxSize * 1024 * 1024) {
        alert(`${file.name}은(는) ${maxSize}MB를 초과합니다.`)
        return false
      }
      return true
    })

    if (multiple) {
      // 총 파일 개수 제한 검사
      if (maxFiles) {
        const totalFiles = currentTotal + value.length + validFiles.length
        if (totalFiles > maxFiles) {
          const allowedCount = maxFiles - currentTotal - value.length
          if (allowedCount <= 0) {
            alert(`최대 ${maxFiles}개의 이미지만 업로드할 수 있습니다.`)
            return
          }
          const limitedFiles = validFiles.slice(0, allowedCount)
          alert(`최대 ${maxFiles}개까지만 선택 가능합니다. ${allowedCount}개만 추가됩니다.`)
          onChange?.([...value, ...limitedFiles])
          return
        }
      }
      onChange?.([...value, ...validFiles])
    } else {
      onChange?.(validFiles.slice(0, 1))
    }
  }

  const removeFile = (index: number) => {
    const newFiles = value.filter((_, i) => i !== index)
    onChange?.(newFiles)
  }

  const isImageFile = (file: File) => {
    return file.type.startsWith('image/')
  }

  return (
    <div className={cn('space-y-2', className)}>
      <Label className="text-sm font-medium">
        {label}
        {required && <span className="ml-1 text-red-500">*</span>}
      </Label>

      <div
        className={cn(
          'rounded-lg border-2 border-dashed p-6 text-center transition-colors',
          dragActive ? 'border-purple-500 bg-purple-50' : 'border-gray-300',
          error && 'border-red-500'
        )}
        onDragEnter={handleDrag}
        onDragLeave={handleDrag}
        onDragOver={handleDrag}
        onDrop={handleDrop}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept={accept}
          multiple={multiple}
          onChange={(e) => {
            const files = Array.from(e.target.files || [])
            handleFiles(files)
          }}
          className="hidden"
        />

        <Upload className="mx-auto mb-3 h-12 w-12 text-gray-400" />
        <p className="mb-2 text-sm text-gray-600">파일을 드래그하거나 클릭하여 업로드</p>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => fileInputRef.current?.click()}
          disabled={!!(maxFiles && currentTotal + value.length >= maxFiles)}
        >
          파일 선택
        </Button>
        <p className="mt-2 text-xs text-gray-500">
          {accept && accept.includes('image/png,image/jpeg,image/jpg,image/webp') 
            ? '지원 형식: PNG, JPEG, JPG, WEBP' 
            : accept && `지원 형식: ${accept}`}
          {maxSize && ` | 최대 ${maxSize}MB`}
          {maxFiles && (
            <span
              className={`ml-2 ${currentTotal + value.length >= maxFiles ? 'font-medium text-red-500' : ''}`}
            >
              ({currentTotal + value.length}/{maxFiles}개)
            </span>
          )}
        </p>
      </div>

      {value.length > 0 && (
        <div className="space-y-2">
          {value.map((file, index) => (
            <div key={index} className="flex items-center gap-3 rounded-lg bg-gray-50 p-3">
              {preview && isImageFile(file) ? (
                <img
                  src={URL.createObjectURL(file)}
                  alt={file.name}
                  className="h-10 w-10 rounded object-cover"
                />
              ) : (
                <ImageIcon className="h-10 w-10 text-gray-400" />
              )}
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{file.name}</p>
                <p className="text-xs text-gray-500">{(file.size / 1024 / 1024).toFixed(2)} MB</p>
              </div>
              <Button type="button" variant="ghost" size="sm" onClick={() => removeFile(index)}>
                <X className="h-4 w-4" />
              </Button>
            </div>
          ))}
        </div>
      )}

      {hint && !error && <p className="text-sm text-gray-500">{hint}</p>}
      {error && <p className="text-sm text-red-500">{error}</p>}
    </div>
  )
}

interface FormGroupProps {
  children: React.ReactNode
  className?: string
}

export function FormGroup({ children, className }: FormGroupProps) {
  return <div className={cn('space-y-4', className)}>{children}</div>
}

interface FormSectionProps {
  title?: string
  description?: string
  children: React.ReactNode
  className?: string
}

export function FormSection({ title, description, children, className }: FormSectionProps) {
  return (
    <div className={cn('space-y-4', className)}>
      {(title || description) && (
        <div className="border-b pb-4">
          {title && <h3 className="text-lg font-semibold">{title}</h3>}
          {description && <p className="mt-1 text-sm text-gray-500">{description}</p>}
        </div>
      )}
      {children}
    </div>
  )
}
