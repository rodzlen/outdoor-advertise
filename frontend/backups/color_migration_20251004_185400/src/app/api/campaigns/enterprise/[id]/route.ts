import { NextRequest, NextResponse } from 'next/server'
import { enterpriseCampaignRepository } from '@/lib/server/repositories/enterprise-campaign'

export const dynamic = 'force-dynamic'

/**
 * GET /api/campaigns/enterprise/[id]
 * Get a specific enterprise campaign draft by ID
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params

    if (!id) {
      return NextResponse.json(
        { error: 'Campaign ID is required' },
        { status: 400 }
      )
    }

    const draft = await enterpriseCampaignRepository.get(id)

    if (!draft) {
      return NextResponse.json(
        { error: 'Enterprise campaign draft not found' },
        { status: 404 }
      )
    }

    return NextResponse.json(draft)
  } catch (error) {
    console.error('Failed to fetch enterprise campaign draft:', error)
    return NextResponse.json(
      {
        error: 'Failed to fetch enterprise campaign draft',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    )
  }
}

/**
 * PUT /api/campaigns/enterprise/[id]
 * Update an existing enterprise campaign draft
 */
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const data = await request.json()

    if (!id) {
      return NextResponse.json(
        { error: 'Campaign ID is required' },
        { status: 400 }
      )
    }

    // Check if draft exists
    const existingDraft = await enterpriseCampaignRepository.get(id)
    if (!existingDraft) {
      return NextResponse.json(
        { error: 'Enterprise campaign draft not found' },
        { status: 404 }
      )
    }

    // Validate data if provided
    if (data.aiPrompt !== undefined) {
      if (typeof data.aiPrompt !== 'string') {
        return NextResponse.json(
          { error: 'AI prompt must be a string' },
          { status: 400 }
        )
      }

      const trimmedPrompt = data.aiPrompt.trim()
      if (trimmedPrompt.length > 0 && trimmedPrompt.length < 10) {
        return NextResponse.json(
          { error: 'AI prompt must be at least 10 characters long' },
          { status: 400 }
        )
      }

      if (trimmedPrompt.length > 500) {
        return NextResponse.json(
          { error: 'AI prompt must be no more than 500 characters long' },
          { status: 400 }
        )
      }
    }

    if (data.duration !== undefined) {
      if (typeof data.duration !== 'number' || data.duration < 1 || data.duration > 12) {
        return NextResponse.json(
          { error: 'Duration must be a number between 1 and 12 months' },
          { status: 400 }
        )
      }
    }

    if (data.budget !== undefined) {
      if (typeof data.budget !== 'number' || data.budget < 10000000) {
        return NextResponse.json(
          { error: 'Budget must be at least 10,000,000 KRW' },
          { status: 400 }
        )
      }
    }

    if (data.adRange) {
      if (data.adRange.startDate && data.adRange.endDate) {
        const startDate = new Date(data.adRange.startDate)
        const endDate = new Date(data.adRange.endDate)

        if (isNaN(startDate.getTime()) || isNaN(endDate.getTime())) {
          return NextResponse.json(
            { error: 'Invalid date format. Use YYYY-MM-DD' },
            { status: 400 }
          )
        }

        if (startDate >= endDate) {
          return NextResponse.json(
            { error: 'End date must be after start date' },
            { status: 400 }
          )
        }
      }
    }

    // Update the draft
    const updatedDraft = await enterpriseCampaignRepository.update(id, data)

    if (!updatedDraft) {
      return NextResponse.json(
        { error: 'Failed to update enterprise campaign draft' },
        { status: 500 }
      )
    }

    return NextResponse.json(updatedDraft)
  } catch (error) {
    console.error('Failed to update enterprise campaign draft:', error)
    return NextResponse.json(
      {
        error: 'Failed to update enterprise campaign draft',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    )
  }
}

/**
 * DELETE /api/campaigns/enterprise/[id]
 * Delete an enterprise campaign draft
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params

    if (!id) {
      return NextResponse.json(
        { error: 'Campaign ID is required' },
        { status: 400 }
      )
    }

    const deletedDraft = await enterpriseCampaignRepository.delete(id)

    if (!deletedDraft) {
      return NextResponse.json(
        { error: 'Enterprise campaign draft not found' },
        { status: 404 }
      )
    }

    return NextResponse.json(deletedDraft)
  } catch (error) {
    console.error('Failed to delete enterprise campaign draft:', error)
    return NextResponse.json(
      {
        error: 'Failed to delete enterprise campaign draft',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    )
  }
}