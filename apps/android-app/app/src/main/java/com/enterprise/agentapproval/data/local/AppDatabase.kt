package com.enterprise.agentapproval.data.local

import android.content.Context
import androidx.room.Database
import androidx.room.Room
import androidx.room.RoomDatabase

@Database(entities = [OfflineDraftEntity::class], version = 1, exportSchema = true)
abstract class AppDatabase : RoomDatabase() {
    abstract fun offlineDraftDao(): OfflineDraftDao

    companion object {
        fun create(context: Context): AppDatabase {
            return Room.databaseBuilder(context, AppDatabase::class.java, "enterprise_approval.db")
                .fallbackToDestructiveMigration()
                .build()
        }
    }
}
