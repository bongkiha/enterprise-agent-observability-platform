package com.enterprise.agentapproval.data.mapper

import com.enterprise.agentapproval.data.remote.ApprovalTaskDto
import com.enterprise.agentapproval.data.remote.EdgeNodeDto
import com.enterprise.agentapproval.data.remote.SecurityTicketDto
import com.enterprise.agentapproval.data.remote.UserDto
import com.enterprise.agentapproval.domain.model.ApprovalTask
import com.enterprise.agentapproval.domain.model.CurrentUser
import com.enterprise.agentapproval.domain.model.EdgeNode
import com.enterprise.agentapproval.domain.model.SecurityTicket

fun UserDto.toDomain() = CurrentUser(id, tenantId, username)
fun ApprovalTaskDto.toDomain() = ApprovalTask(id, title, category, riskLevel, status, expiresAt)
fun SecurityTicketDto.toDomain() = SecurityTicket(id, title, priority, status, assigneeId)
fun EdgeNodeDto.toDomain() = EdgeNode(id, name, status, lastSeenAt)
