import webpush from 'web-push'
import dotenv from 'dotenv'
import pool from '../config/database.js'

dotenv.config()

// Configure VAPID keys (generate once and store in .env)
const vapidKeys = {
  publicKey: process.env.VAPID_PUBLIC_KEY || '',
  privateKey: process.env.VAPID_PRIVATE_KEY || ''
}

const contact = process.env.VAPID_CONTACT || process.env.SMTP_USER
const configured = contact && vapidKeys.publicKey && vapidKeys.privateKey
if (configured) {
  webpush.setVapidDetails(
    'mailto:' + contact,
    vapidKeys.publicKey,
    vapidKeys.privateKey
  )
  console.log('✅ Push notifications configured')
} else {
  console.log('⚠️ Push notifications not configured (VAPID keys or contact missing)')
}

export const sendPushNotification = async (userId, notification) => {
  if (!configured) return { success: false, message: 'Push notifications disabled' }
  try {
    // Get user's push subscriptions
    const subscriptions = await pool.query(
      'SELECT endpoint, p256dh, auth FROM push_subscriptions WHERE user_id = $1',
      [userId]
    )

    if (subscriptions.rows.length === 0) {
      return { success: false, message: 'No push subscriptions found' }
    }

    const payload = JSON.stringify({
      title: notification.title,
      body: notification.message,
      icon: '/icon-192x192.png',
      badge: '/badge-72x72.png',
      data: {
        url: notification.link || '/',
        ...notification.data
      }
    })

    const results = await Promise.allSettled(
      subscriptions.rows.map(sub => {
        const subscription = {
          endpoint: sub.endpoint,
          keys: {
            p256dh: sub.p256dh,
            auth: sub.auth
          }
        }

        return webpush.sendNotification(subscription, payload)
      })
    )

    const successful = results.filter(r => r.status === 'fulfilled').length
    const failed = results.filter(r => r.status === 'rejected').length

    console.log(`📱 Push sent: ${successful} successful, ${failed} failed`)

    return {
      success: successful > 0,
      successful,
      failed
    }
  } catch (error) {
    console.error('❌ Push notification error:', error)
    return { success: false, error: error.message }
  }
}

export const getVapidPublicKey = () => {
  return configured ? vapidKeys.publicKey : ''
}

