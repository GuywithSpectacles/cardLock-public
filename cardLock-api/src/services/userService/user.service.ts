// src/services/userService/user.service.ts
import bcrypt from 'bcrypt';
import { eq, and, ilike, desc, asc, count, isNotNull } from 'drizzle-orm';
import { db } from '../../database/index.js';
import {
  users,
  type User,
  type NewUser,
  type PublicUser,
  insertUserSchema,
} from '../../database/schemas/user.schema.js';
import { AppError } from '../../middleware/errorHandler.js';
import {
  AdminUserListItem,
  PaginatedResult,
  PaginationOptions,
  UserFilters,
} from './user.interface.js';

export class UserService {
  static async createUser(
    userData: Omit<NewUser, 'id' | 'createdAt' | 'updatedAt'> & {
      password: string;
    }
  ): Promise<PublicUser> {
    try {
      // Debug logging to see what type marginCentsPerLiter is
      console.log('UserData before validation:', {
        marginCentsPerLiter: userData.marginCentsPerLiter,
        type: typeof userData.marginCentsPerLiter,
      });

      // Validate input
      const validatedData = insertUserSchema.parse(userData);

      // Check if user already exists
      const existingUser = await db
        .select()
        .from(users)
        .where(eq(users.email, validatedData.email))
        .limit(1);

      if (existingUser.length > 0) {
        throw new AppError('Email already registered', 400);
      }

      // Hash password
      const saltRounds = parseInt(process.env.BCRYPT_ROUNDS || '12');
      const hashedPassword = await bcrypt.hash(userData.password, saltRounds);

      // Create user
      const newUsers = await db
        .insert(users)
        .values({
          ...validatedData,
          password: hashedPassword,
          marginCentsPerLiter: validatedData.marginCentsPerLiter
            ? validatedData.marginCentsPerLiter.toString()
            : null,
          metadata: validatedData.metadata || null,
        })
        .returning({
          id: users.id,
          email: users.email,
          firstName: users.firstName,
          lastName: users.lastName,
          role: users.role,
          isActive: users.isActive,
          businessName: users.businessName,
          address: users.address,
          website: users.website,
          noOfCards: users.noOfCards,
          currentSuppliers: users.currentSuppliers,
          phoneCall: users.phoneCall,
          contactNumber: users.contactNumber,
          stateProvince: users.stateProvince,
          marginCentsPerLiter: users.marginCentsPerLiter,
          signupDate: users.signupDate,
          notes: users.notes,
          metadata: users.metadata,
          lastLoginAt: users.lastLoginAt,
          emailVerifiedAt: users.emailVerifiedAt,
          createdAt: users.createdAt,
          updatedAt: users.updatedAt,
        });

      return newUsers[0] as PublicUser;
    } catch (error) {
      if (error instanceof AppError) {
        throw error;
      }
      throw new AppError('Failed to create user', 500);
    }
  }

  static async findUserByEmail(
    email: string,
    includePassword = false
  ): Promise<User | null> {
    try {
      const userQuery = db
        .select()
        .from(users)
        .where(eq(users.email, email))
        .limit(1);

      const result = await userQuery;

      if (result.length === 0) {
        return null;
      }

      const user = result[0];

      if (!includePassword) {
        const { password, ...userWithoutPassword } = user;
        return userWithoutPassword as User;
      }

      return user;
    } catch (error) {
      throw new AppError('Failed to find user by email', 500);
    }
  }

  static async findUserById(
    id: string,
    includePassword = false
  ): Promise<PublicUser | null> {
    try {
      const result = await db
        .select()
        .from(users)
        .where(eq(users.id, id))
        .limit(1);

      if (result.length === 0) {
        return null;
      }

      const user = result[0];

      if (!includePassword) {
        const { password, ...userWithoutPassword } = user;
        return userWithoutPassword as PublicUser;
      }

      return user as PublicUser;
    } catch (error) {
      throw new AppError('Failed to find user by ID', 500);
    }
  }

  static async verifyPassword(
    plainPassword: string,
    hashedPassword: string
  ): Promise<boolean> {
    try {
      return bcrypt.compare(plainPassword, hashedPassword);
    } catch (error) {
      throw new AppError('Failed to verify password', 500);
    }
  }

  static async updateLastLogin(userId: string): Promise<void> {
    try {
      await db
        .update(users)
        .set({
          lastLoginAt: new Date(),
          updatedAt: new Date(),
        })
        .where(eq(users.id, userId));
    } catch (error) {
      throw new AppError('Failed to update last login', 500);
    }
  }

  static async updateUser(
    userId: string,
    updateData: Partial<Omit<User, 'id' | 'createdAt'>>
  ): Promise<PublicUser> {
    try {
      // Hash password if being updated
      if (updateData.password) {
        const saltRounds = parseInt(process.env.BCRYPT_ROUNDS || '12');
        updateData.password = await bcrypt.hash(
          updateData.password,
          saltRounds
        );
      }

      // Handle metadata merging
      let finalMetadata =
        updateData.metadata !== undefined ? updateData.metadata : null;

      const processedUpdateData = {
        ...updateData,
        // Convert marginCentsPerLiter to string for decimal field if provided
        marginCentsPerLiter: updateData.marginCentsPerLiter
          ? updateData.marginCentsPerLiter.toString()
          : updateData.marginCentsPerLiter,
        metadata: finalMetadata,
        signupDate: updateData.signupDate
          ? new Date(updateData.signupDate)
          : updateData.signupDate,
      };

      const updatedUsers = await db
        .update(users)
        .set({
          ...processedUpdateData,
          updatedAt: new Date(),
        })
        .where(eq(users.id, userId))
        .returning({
          id: users.id,
          email: users.email,
          firstName: users.firstName,
          lastName: users.lastName,
          role: users.role,
          isActive: users.isActive,
          businessName: users.businessName,
          address: users.address,
          website: users.website,
          noOfCards: users.noOfCards,
          currentSuppliers: users.currentSuppliers,
          phoneCall: users.phoneCall,
          contactNumber: users.contactNumber,
          stateProvince: users.stateProvince,
          marginCentsPerLiter: users.marginCentsPerLiter,
          signupDate: users.signupDate,
          notes: users.notes,
          metadata: users.metadata,
          lastLoginAt: users.lastLoginAt,
          emailVerifiedAt: users.emailVerifiedAt,
          createdAt: users.createdAt,
          updatedAt: users.updatedAt,
        });

      if (updatedUsers.length === 0) {
        throw new AppError('User not found', 404);
      }

      return updatedUsers[0] as PublicUser;
    } catch (error) {
      if (error instanceof AppError) {
        throw error;
      }
      throw new AppError('Failed to update user', 500);
    }
  }

  static async deleteUser(userId: string): Promise<void> {
    try {
      const result = await db
        .delete(users)
        .where(eq(users.id, userId))
        .returning({ id: users.id });

      if (result.length === 0) {
        throw new AppError('User not found', 404);
      }
    } catch (error) {
      if (error instanceof AppError) {
        throw error;
      }
      throw new AppError('Failed to delete user', 500);
    }
  }

  static async getUsersByRole(
    role: 'admin' | 'user'
  ): Promise<AdminUserListItem[]> {
    try {
      const result = await db
        .select({
          id: users.id,
          email: users.email,
          role: users.role,
          isActive: users.isActive,
          businessName: users.businessName,
          noOfCards: users.noOfCards,
          stateProvince: users.stateProvince,
          signupDate: users.signupDate,
          lastLoginAt: users.lastLoginAt,
          emailVerifiedAt: users.emailVerifiedAt,
          createdAt: users.createdAt,
          metadata: users.metadata,
        })
        .from(users)
        .where(eq(users.role, role))
        .orderBy(desc(users.createdAt));

      return result as AdminUserListItem[];
    } catch (error) {
      throw new AppError('Failed to get users by role', 500);
    }
  }

  static async getUsersWithPagination(
    filters: UserFilters = {},
    pagination: PaginationOptions = {}
  ): Promise<PaginatedResult<AdminUserListItem>> {
    try {
      const { role, isActive, search, stateProvince } = filters;

      const {
        page = 1,
        limit = 10,
        sortBy = 'createdAt',
        sortOrder = 'desc',
      } = pagination;

      // Validate pagination parameters
      const validatedPage = Math.max(1, page);
      const validatedLimit = Math.min(Math.max(1, limit), 100);
      const offset = (validatedPage - 1) * validatedLimit;

      // Build where conditions
      const conditions = [];

      if (role) {
        conditions.push(eq(users.role, role));
      }

      if (isActive !== undefined) {
        conditions.push(eq(users.isActive, isActive));
      }

      if (search) {
        const searchPattern = `%${search.toLowerCase()}%`;
        conditions.push(ilike(users.email, searchPattern));
      }

      if (stateProvince) {
        conditions.push(eq(users.stateProvince, stateProvince));
      }

      const whereClause =
        conditions.length > 0 ? and(...conditions) : undefined;

      // Determine sort column and order
      let sortColumn;
      switch (sortBy) {
        case 'email':
          sortColumn = users.email;
          break;
        case 'businessName':
          sortColumn = users.businessName;
          break;
        case 'signupDate':
          sortColumn = users.signupDate;
          break;
        default:
          sortColumn = users.createdAt;
      }

      const sortFn = sortOrder === 'asc' ? asc : desc;

      // Get total count
      const [{ total }] = await db
        .select({ total: count() })
        .from(users)
        .where(whereClause);

      // Get paginated data
      const data = await db
        .select({
          id: users.id,
          email: users.email,
          role: users.role,
          isActive: users.isActive,
          businessName: users.businessName,
          noOfCards: users.noOfCards,
          stateProvince: users.stateProvince,
          signupDate: users.signupDate,
          lastLoginAt: users.lastLoginAt,
          emailVerifiedAt: users.emailVerifiedAt,
          createdAt: users.createdAt,
          metadata: users.metadata,
        })
        .from(users)
        .where(whereClause)
        .orderBy(sortFn(sortColumn))
        .limit(validatedLimit)
        .offset(offset);

      // Calculate pagination info
      const totalPages = Math.ceil(total / validatedLimit);
      const hasNextPage = validatedPage < totalPages;
      const hasPrevPage = validatedPage > 1;

      return {
        data: data as AdminUserListItem[],
        pagination: {
          page: validatedPage,
          limit: validatedLimit,
          total,
          totalPages,
          hasNextPage,
          hasPrevPage,
        },
      };
    } catch (error) {
      throw new AppError('Failed to get users with pagination', 500);
    }
  }

  static async activateUser(userId: string): Promise<PublicUser> {
    try {
      return this.updateUser(userId, { isActive: true });
    } catch (error) {
      if (error instanceof AppError) {
        throw error;
      }
      throw new AppError('Failed to activate user', 500);
    }
  }

  static async deactivateUser(userId: string): Promise<PublicUser> {
    try {
      return this.updateUser(userId, { isActive: false });
    } catch (error) {
      if (error instanceof AppError) {
        throw error;
      }
      throw new AppError('Failed to deactivate user', 500);
    }
  }

  static async verifyEmail(userId: string): Promise<PublicUser> {
    try {
      return this.updateUser(userId, { emailVerifiedAt: new Date() });
    } catch (error) {
      if (error instanceof AppError) {
        throw error;
      }
      throw new AppError('Failed to verify email', 500);
    }
  }

  static async getUniqueStateProvinces(): Promise<string[]> {
    try {
      const result = await db
        .selectDistinct({ stateProvince: users.stateProvince })
        .from(users)
        .where(eq(users.isActive, true))
        .orderBy(asc(users.stateProvince));

      return result
        .map((row) => row.stateProvince)
        .filter((state): state is string => state !== null);
    } catch (error) {
      throw new AppError('Failed to get unique state/provinces', 500);
    }
  }

  static async getUserStatistics() {
    try {
      const [adminUsers, regularUsers] = await Promise.all([
        this.getUsersByRole('admin'),
        this.getUsersByRole('user'),
      ]);

      const allUsers = [...adminUsers, ...regularUsers];
      const activeUsers = allUsers.filter((user) => user.isActive);
      const emailVerifiedUsers = allUsers.filter(
        (user) => user.emailVerifiedAt !== null
      );

      // Recent signups (last 30 days)
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
      const recentSignups = allUsers.filter(
        (user) => user.createdAt >= thirtyDaysAgo
      );

      return {
        total: allUsers.length,
        byRole: {
          admin: adminUsers.length,
          user: regularUsers.length,
        },
        byStatus: {
          active: activeUsers.length,
          inactive: allUsers.length - activeUsers.length,
        },
        emailVerified: emailVerifiedUsers.length,
        recentSignups: recentSignups.length,
      };
    } catch (error) {
      throw new AppError('Failed to get user statistics', 500);
    }
  }
}
