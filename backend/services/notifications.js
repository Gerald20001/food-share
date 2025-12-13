import pool from '../config/database.js'
import { sendNotificationEmail } from './email.js'
import { sendPushNotification } from './push.js'

export const createNotification = async (userId, notification, sendImmediate = true) => {
  try {
    const { type, title, message, link, data } = notification

    // Create notification record
    const result = await pool.query(
      `INSERT INTO notifications (user_id, type, title, message, link)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, created_at`,
      [userId, type, title, message, link || null]
    )

    const notificationId = result.rows[0].id

    if (sendImmediate) {
      await sendNotification(userId, notificationId, { type, title, message, link, data })
    }

    return { success: true, id: notificationId }
  } catch (error) {
    console.error('Error creating notification:', error)
    return { success: false, error: error.message }
  }
}

export const sendNotification = async (userId, notificationId, notification) => {
  try {
    // Get user and preferences
    const notificationType = notification.type || 'new_announcement'
    
    // Map notification types to preference field names
    const typeMapping = {
      'new_announcement': 'new_announcements',
      'reservation_requested': 'reservation_updates',
      'reservation_approved': 'reservation_updates',
      'reservation_rejected': 'reservation_updates',
      'reservation_completed': 'reservation_updates',
      'new_review': 'reviews',
      'announcement_expiring': 'new_announcements'
    }
    
    const preferenceField = typeMapping[notificationType] || 'new_announcements'
    
    // Get all preference fields to avoid SQL injection
    const userResult = await pool.query(
      `SELECT u.email, u.language,
              COALESCE(np.email_enabled, true) as email_enabled,
              COALESCE(np.push_enabled, true) as push_enabled,
              COALESCE(np.email_new_announcements, true) as email_new_announcements,
              COALESCE(np.email_reservation_updates, true) as email_reservation_updates,
              COALESCE(np.email_reviews, true) as email_reviews,
              COALESCE(np.push_new_announcements, true) as push_new_announcements,
              COALESCE(np.push_reservation_updates, true) as push_reservation_updates,
              COALESCE(np.push_reviews, true) as push_reviews
       FROM users u
       LEFT JOIN notification_preferences np ON u.id = np.user_id
       WHERE u.id = $1`,
      [userId]
    )

    if (userResult.rows.length === 0) {
      return { success: false, message: 'User not found' }
    }

    const user = userResult.rows[0]
    let emailSent = false
    let pushSent = false

    // Get the correct preference field based on notification type
    const emailPreferenceField = `email_${preferenceField}`
    const pushPreferenceField = `push_${preferenceField}`
    const emailTypeEnabled = user[emailPreferenceField] !== false
    const pushTypeEnabled = user[pushPreferenceField] !== false

    // Debug logging
    console.log(`📧 Email notification check for user ${userId}:`, {
      email: user.email,
      email_enabled: user.email_enabled,
      emailTypeEnabled: emailTypeEnabled,
      preferenceField: preferenceField,
      emailPreferenceField: emailPreferenceField,
      notificationType: notificationType,
      userPreferences: {
        email_new_announcements: user.email_new_announcements,
        email_reservation_updates: user.email_reservation_updates,
        email_reviews: user.email_reviews
      }
    })

    // Send email if enabled
    if (user.email_enabled && emailTypeEnabled) {
      console.log(`📧 Attempting to send email to ${user.email} for notification type: ${notificationType}`)
      const emailResult = await sendNotificationEmail(user, notification)
      emailSent = emailResult.success
      
      if (emailResult.success) {
        console.log(`✅ Email sent successfully to ${user.email}`)
      } else {
        console.log(`❌ Email failed to send to ${user.email}:`, emailResult.error || emailResult.message)
      }

      if (notificationId) {
        await pool.query(
          'UPDATE notifications SET email_sent = $1 WHERE id = $2',
          [emailSent, notificationId]
        )
      }
    } else {
      console.log(`⚠️ Email not sent to ${user.email}: email_enabled=${user.email_enabled}, emailTypeEnabled=${emailTypeEnabled}, preferenceField=${preferenceField}`)
    }

    // Send push if enabled
    if (user.push_enabled && pushTypeEnabled) {
      const pushResult = await sendPushNotification(userId, notification)
      pushSent = pushResult.success

      if (notificationId) {
        await pool.query(
          'UPDATE notifications SET push_sent = $1 WHERE id = $2',
          [pushSent, notificationId]
        )
      }
    }

    return { success: true, emailSent, pushSent }
  } catch (error) {
    console.error('Error sending notification:', error)
    return { success: false, error: error.message }
  }
}

// Helper functions for common notification types
export const notifyNewAnnouncement = async (volunteerIds, announcement) => {
  const notifications = volunteerIds.map(userId =>
    createNotification(userId, {
      type: 'new_announcement',
      title: 'New Food Available! 🍽️',
      message: `New announcement: ${announcement.title}`,
      link: `/announcement/${announcement.id}`
    })
  )

  return Promise.all(notifications)
}

export const notifyReservationUpdate = async (userId, reservation, status) => {
  const statusMessages = {
    approved: { title: 'Reservation Approved! ✅', message: 'Your reservation request has been approved' },
    rejected: { title: 'Reservation Rejected', message: 'Your reservation request has been rejected' },
    completed: { title: 'Reservation Completed', message: 'The reservation has been marked as completed' }
  }

  const msg = statusMessages[status] || { title: 'Reservation Update', message: `Reservation status: ${status}` }

  return createNotification(userId, {
    type: `reservation_${status}`,
    title: msg.title,
    message: msg.message,
    link: `/bookings`
  })
}

// Notify organization when volunteer creates a reservation request
export const notifyReservationRequested = async (organizationId, reservationData) => {
  try {
    const { volunteerName, announcementTitle, reservationId, volunteerMessage } = reservationData
    
    const title = 'New Reservation Request! 📋'
    const message = volunteerMessage 
      ? `${volunteerName} wants to reserve "${announcementTitle}". Message: "${volunteerMessage}"`
      : `${volunteerName} wants to reserve "${announcementTitle}"`

    console.log(`📧 Creating notification for organization ${organizationId}:`, { title, message })
    
    const result = await createNotification(organizationId, {
      type: 'reservation_requested',
      title,
      message,
      link: `/dashboard`
    })
    
    console.log(`📧 Notification result:`, result)
    return result
  } catch (error) {
    console.error('❌ Error in notifyReservationRequested:', error)
    throw error
  }
}

