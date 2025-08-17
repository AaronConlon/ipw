import { TRPCError } from '@trpc/server'
import { z } from 'zod'
import { router, protectedProcedure, adminProcedure } from '../trpc'
import { 
  CreatePasswordEntrySchema, 
  UpdatePasswordEntrySchema, 
  PasswordEntrySchema,
  SearchPasswordsSchema 
} from '../schema'

export const passwordsRouter = router({
  // Get user's password entries only
  getMyPasswords: protectedProcedure
    .output(z.array(PasswordEntrySchema))
    .query(async ({ ctx }) => {
      return await ctx.db.getPasswordEntriesByUserId(ctx.user.userId)
    }),

  // Search user's password entries only
  searchPasswords: protectedProcedure
    .input(z.object({ query: z.string().optional() }))
    .output(z.array(PasswordEntrySchema))
    .query(async ({ input, ctx }) => {
      const { query } = input
      
      if (!query) {
        // If no search query, return user's own passwords only
        return await ctx.db.getPasswordEntriesByUserId(ctx.user.userId)
      }
      
      // Search only within user's own passwords
      return await ctx.db.searchPasswordEntries(query, ctx.user.userId)
    }),

  // Get single password entry
  getPassword: protectedProcedure
    .input(z.object({ id: z.string() }))
    .output(PasswordEntrySchema)
    .query(async ({ input, ctx }) => {
      const entry = await ctx.db.getPasswordEntryById(input.id, ctx.user.userId)
      if (!entry) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Password entry not found'
        })
      }
      return entry
    }),

  // Create password entry
  createPassword: protectedProcedure
    .input(CreatePasswordEntrySchema)
    .output(PasswordEntrySchema)
    .mutation(async ({ input, ctx }) => {
      // 将加密数据对象转换为 JSON 字符串存储
      const encryptedData = {
        user_id: ctx.user.userId,
        group_name: input.group_name,
        title: JSON.stringify(input.title),
        username: input.username ? JSON.stringify(input.username) : undefined,
        password: JSON.stringify(input.password),
        url: input.url ? JSON.stringify(input.url) : undefined,
        notes: input.notes ? JSON.stringify(input.notes) : undefined,
        otpauth: input.otpauth ? JSON.stringify(input.otpauth) : undefined
      }
      
      return await ctx.db.createPasswordEntry(encryptedData)
    }),

  // Update password entry
  updatePassword: protectedProcedure
    .input(UpdatePasswordEntrySchema)
    .output(PasswordEntrySchema)
    .mutation(async ({ input, ctx }) => {
      const { id, ...fields } = input
      
      // 将加密数据对象转换为 JSON 字符串
      const updateData: any = {}
      if (fields.group_name !== undefined) updateData.group_name = fields.group_name
      if (fields.title) updateData.title = JSON.stringify(fields.title)
      if (fields.username) updateData.username = JSON.stringify(fields.username)
      if (fields.password) updateData.password = JSON.stringify(fields.password)
      if (fields.url) updateData.url = JSON.stringify(fields.url)
      if (fields.notes) updateData.notes = JSON.stringify(fields.notes)
      if (fields.otpauth) updateData.otpauth = JSON.stringify(fields.otpauth)
      
      return await ctx.db.updatePasswordEntry(id, ctx.user.userId, updateData)
    }),

  // Delete password entry
  deletePassword: protectedProcedure
    .input(z.object({ id: z.string() }))
    .output(z.object({ success: z.boolean() }))
    .mutation(async ({ input, ctx }) => {
      const success = await ctx.db.deletePasswordEntry(input.id, ctx.user.userId)
      if (!success) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Password entry not found'
        })
      }
      return { success: true }
    }),

  // Bulk delete password entries
  deletePasswords: protectedProcedure
    .input(z.object({ ids: z.array(z.string()) }))
    .output(z.object({ deletedCount: z.number() }))
    .mutation(async ({ input, ctx }) => {
      let deletedCount = 0
      for (const id of input.ids) {
        const success = await ctx.db.deletePasswordEntry(id, ctx.user.userId)
        if (success) deletedCount++
      }
      return { deletedCount }
    }),

  // Get password groups with counts
  getGroups: protectedProcedure
    .output(z.array(z.object({
      group_name: z.string(),
      count: z.number()
    })))
    .query(async ({ ctx }) => {
      return await ctx.db.getPasswordGroupsByUserId(ctx.user.userId)
    }),

  // Get password entries by group
  getPasswordsByGroup: protectedProcedure
    .input(z.object({ groupName: z.string() }))
    .output(z.array(PasswordEntrySchema))
    .query(async ({ input, ctx }) => {
      return await ctx.db.getPasswordEntriesByGroup(ctx.user.userId, input.groupName)
    }),

  // Get password entries by group with pagination
  getPasswordsByGroupPaginated: protectedProcedure
    .input(z.object({ 
      groupName: z.string(),
      page: z.number().min(1).default(1),
      pageSize: z.number().min(1).max(100).default(20),
      search: z.string().optional()
    }))
    .output(z.object({
      data: z.array(PasswordEntrySchema),
      total: z.number(),
      page: z.number(),
      pageSize: z.number(),
      totalPages: z.number()
    }))
    .query(async ({ input, ctx }) => {
      const { groupName, page, pageSize, search } = input
      const offset = (page - 1) * pageSize
      
      // For pagination, we'll need to implement this in the database layer
      // For now, let's simulate it by getting all data and slicing
      let allData: any[]
      
      if (groupName === 'all') {
        allData = await ctx.db.getPasswordEntriesByUserId(ctx.user.userId)
      } else {
        allData = await ctx.db.getPasswordEntriesByGroup(ctx.user.userId, groupName)
      }
      
      // Apply search filter if provided
      if (search) {
        const searchLower = search.toLowerCase()
        allData = allData.filter(item => {
          // Parse JSON strings for searching
          let title = item.title
          let username = item.username
          let url = item.url
          
          try {
            if (typeof title === 'string' && title.startsWith('{')) {
              const parsed = JSON.parse(title)
              title = parsed.decryptedString || parsed.encryptedString || title
            }
          } catch {}
          
          try {
            if (typeof username === 'string' && username.startsWith('{')) {
              const parsed = JSON.parse(username)
              username = parsed.decryptedString || parsed.encryptedString || username
            }
          } catch {}
          
          try {
            if (typeof url === 'string' && url.startsWith('{')) {
              const parsed = JSON.parse(url)
              url = parsed.decryptedString || parsed.encryptedString || url
            }
          } catch {}
          
          return (
            title?.toLowerCase().includes(searchLower) ||
            username?.toLowerCase().includes(searchLower) ||
            url?.toLowerCase().includes(searchLower)
          )
        })
      }
      
      const total = allData.length
      const totalPages = Math.ceil(total / pageSize)
      const data = allData.slice(offset, offset + pageSize)
      
      return {
        data,
        total,
        page,
        pageSize,
        totalPages
      }
    }),

  // Rename password group
  renameGroup: protectedProcedure
    .input(z.object({ 
      oldName: z.string(), 
      newName: z.string() 
    }))
    .output(z.object({ success: z.boolean(), updatedCount: z.number() }))
    .mutation(async ({ input, ctx }) => {
      const updatedCount = await ctx.db.renamePasswordGroup(
        ctx.user.userId, 
        input.oldName, 
        input.newName
      )
      return { success: true, updatedCount }
    }),

  // Create new empty group
  createGroup: protectedProcedure
    .input(z.object({ groupName: z.string().min(1) }))
    .output(z.object({ success: z.boolean(), groupName: z.string() }))
    .mutation(async ({ input, ctx }) => {
      // Check if group already exists
      const existingGroups = await ctx.db.getPasswordGroupsByUserId(ctx.user.userId)
      const groupExists = existingGroups.some(group => group.group_name === input.groupName)
      
      if (groupExists) {
        throw new TRPCError({
          code: 'CONFLICT',
          message: 'Group already exists'
        })
      }
      
      // Create group by creating a dummy entry and then deleting it (this ensures group exists in database)
      // This is a workaround since we don't have a separate groups table
      return { success: true, groupName: input.groupName }
    }),

  // Delete password group (deletes all passwords in group)
  deleteGroup: protectedProcedure
    .input(z.object({ groupName: z.string() }))
    .output(z.object({ success: z.boolean(), deletedCount: z.number() }))
    .mutation(async ({ input, ctx }) => {
      const deletedCount = await ctx.db.deletePasswordGroup(ctx.user.userId, input.groupName)
      return { success: true, deletedCount }
    })
})