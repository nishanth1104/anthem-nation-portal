/**
 * Mock Supabase client for demo mode
 * Returns mock data for all database operations
 */

import {
  mockProfile,
  mockProjects,
  mockDeliverables,
  mockCalendarEntries,
  mockBrandKits,
  mockTemplates,
  mockScheduledPosts,
  mockWorkflows,
  mockAccounts,
} from './mockData';

// Mock query builder that returns promises
class MockQueryBuilder {
  private tableName: string;
  private mockData: any[];
  private filters: any[] = [];
  private selectedColumns = '*';
  private limitValue?: number;
  private orderColumn?: string;
  private orderAscending = true;

  constructor(tableName: string) {
    this.tableName = tableName;
    this.mockData = this.getMockDataForTable(tableName);
  }

  private getMockDataForTable(table: string): any[] {
    const dataMap: Record<string, any[]> = {
      profiles: [mockProfile],
      projects: mockProjects,
      media_deliverables: mockDeliverables,
      content_calendar_entries: mockCalendarEntries,
      brand_kits: mockBrandKits,
      video_templates: mockTemplates,
      scheduled_posts: mockScheduledPosts,
      automation_workflows: mockWorkflows,
      accounts: mockAccounts,
      deliverable_reviews: [],
      deliverable_revisions: [],
      brand_assets: [],
      ai_processing_jobs: [],
      social_post_analytics: [],
      template_parameters: [],
      video_comments: [],
      workflow_executions: [],
    };
    return dataMap[table] || [];
  }

  select(columns: string = '*') {
    this.selectedColumns = columns;
    return this;
  }

  eq(column: string, value: any) {
    this.filters.push({ column, operator: 'eq', value });
    return this;
  }

  neq(column: string, value: any) {
    this.filters.push({ column, operator: 'neq', value });
    return this;
  }

  gt(column: string, value: any) {
    this.filters.push({ column, operator: 'gt', value });
    return this;
  }

  gte(column: string, value: any) {
    this.filters.push({ column, operator: 'gte', value });
    return this;
  }

  lt(column: string, value: any) {
    this.filters.push({ column, operator: 'lt', value });
    return this;
  }

  lte(column: string, value: any) {
    this.filters.push({ column, operator: 'lte', value });
    return this;
  }

  in(column: string, values: any[]) {
    this.filters.push({ column, operator: 'in', value: values });
    return this;
  }

  is(column: string, value: any) {
    this.filters.push({ column, operator: 'is', value });
    return this;
  }

  like(column: string, pattern: string) {
    this.filters.push({ column, operator: 'like', value: pattern });
    return this;
  }

  ilike(column: string, pattern: string) {
    this.filters.push({ column, operator: 'ilike', value: pattern });
    return this;
  }

  order(column: string, options?: { ascending?: boolean }) {
    this.orderColumn = column;
    this.orderAscending = options?.ascending !== false;
    return this;
  }

  limit(count: number) {
    this.limitValue = count;
    return this;
  }

  single() {
    return this.then((result: any) => {
      if (result.data && result.data.length > 0) {
        return { data: result.data[0], error: null };
      }
      return { data: null, error: { message: 'No rows found' } };
    });
  }

  maybeSingle() {
    return this.then((result: any) => {
      if (result.data && result.data.length > 0) {
        return { data: result.data[0], error: null };
      }
      return { data: null, error: null };
    });
  }

  private applyFilters(data: any[]): any[] {
    return data.filter((item) => {
      return this.filters.every((filter) => {
        const itemValue = item[filter.column];
        switch (filter.operator) {
          case 'eq':
            return itemValue === filter.value;
          case 'neq':
            return itemValue !== filter.value;
          case 'gt':
            return itemValue > filter.value;
          case 'gte':
            return itemValue >= filter.value;
          case 'lt':
            return itemValue < filter.value;
          case 'lte':
            return itemValue <= filter.value;
          case 'in':
            return filter.value.includes(itemValue);
          case 'is':
            return itemValue === filter.value;
          case 'like':
          case 'ilike':
            return String(itemValue).toLowerCase().includes(String(filter.value).toLowerCase().replace(/%/g, ''));
          default:
            return true;
        }
      });
    });
  }

  then(resolve: any, reject?: any) {
    return new Promise((res, rej) => {
      setTimeout(() => {
        try {
          let data = [...this.mockData];

          // Apply filters
          data = this.applyFilters(data);

          // Apply ordering
          if (this.orderColumn) {
            data.sort((a, b) => {
              const aVal = a[this.orderColumn!];
              const bVal = b[this.orderColumn!];
              const comparison = aVal < bVal ? -1 : aVal > bVal ? 1 : 0;
              return this.orderAscending ? comparison : -comparison;
            });
          }

          // Apply limit
          if (this.limitValue) {
            data = data.slice(0, this.limitValue);
          }

          const result = { data, error: null, count: data.length, status: 200, statusText: 'OK' };
          res(resolve(result));
        } catch (error) {
          rej(reject ? reject(error) : error);
        }
      }, 100); // Small delay to simulate network latency
    });
  }

  // Insert mock
  insert(values: any) {
    return {
      select: () => {
        return Promise.resolve({
          data: Array.isArray(values) ? values : [values],
          error: null,
        });
      },
    };
  }

  // Update mock
  update(values: any) {
    return this;
  }

  // Delete mock
  delete() {
    return Promise.resolve({ data: null, error: null });
  }

  // Upsert mock
  upsert(values: any) {
    return {
      select: () => {
        return Promise.resolve({
          data: Array.isArray(values) ? values : [values],
          error: null,
        });
      },
    };
  }
}

// Mock Supabase client
export const createMockSupabaseClient = () => {
  return {
    from: (table: string) => new MockQueryBuilder(table),
    auth: {
      getSession: () =>
        Promise.resolve({
          data: {
            session: {
              user: {
                id: 'mock-user-1',
                email: 'demo@anthemnation.com',
                app_metadata: {},
                user_metadata: {},
                aud: 'authenticated',
                created_at: '2024-01-01T00:00:00Z',
              },
              access_token: 'mock-token',
              refresh_token: 'mock-refresh',
              expires_in: 3600,
              token_type: 'bearer',
            },
          },
          error: null,
        }),
      getUser: () =>
        Promise.resolve({
          data: {
            user: {
              id: 'mock-user-1',
              email: 'demo@anthemnation.com',
              app_metadata: {},
              user_metadata: {},
              aud: 'authenticated',
              created_at: '2024-01-01T00:00:00Z',
            },
          },
          error: null,
        }),
      signInWithOtp: () =>
        Promise.resolve({
          data: { user: null, session: null },
          error: null,
        }),
      signInWithPassword: () =>
        Promise.resolve({
          data: {
            user: {
              id: 'mock-user-1',
              email: 'demo@anthemnation.com',
            },
            session: { access_token: 'mock-token' },
          },
          error: null,
        }),
      signOut: () => Promise.resolve({ error: null }),
      onAuthStateChange: () => {
        return {
          data: { subscription: { unsubscribe: () => {} } },
        };
      },
    },
    channel: (name: string) => {
      const channelInstance = {
        on: (event: string, filter: any, callback?: any) => {
          // Return the channel instance to allow chaining
          return channelInstance;
        },
        subscribe: (callback?: any) => {
          // Call callback immediately to simulate successful subscription
          if (callback) {
            setTimeout(() => callback('SUBSCRIBED'), 0);
          }
          return 'SUBSCRIBED';
        },
        unsubscribe: () => Promise.resolve({ error: null }),
      };
      return channelInstance;
    },
    removeChannel: (channel: any) => Promise.resolve({ error: null }),
  };
};
