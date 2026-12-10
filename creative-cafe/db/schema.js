import {sql} from 'drizzle-orm';
import {sqliteTable,text,integer,index,check} from 'drizzle-orm/sqlite-core';

export const reservations=sqliteTable('reservations',{
 id:text('id').primaryKey(),name:text('name').notNull(),mobile:text('mobile').notNull(),
 date:text('date').notNull(),time:text('time').notNull(),guests:integer('guests').notNull(),
 notes:text('notes').notNull().default(''),occasion:text('occasion').notNull().default(''),
 status:text('status').notNull().default('Pending'),
 created_at:text('created_at').notNull().default(sql`CURRENT_TIMESTAMP`),
},t=>[index('reservations_date_time').on(t.date,t.time),
 check('valid_guests',sql`${t.guests} BETWEEN 1 AND 999`),
 check('valid_status',sql`${t.status} IN ('Pending','Confirmed','Completed','Cancelled')`)]);
