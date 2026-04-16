export async function getUserProfile(req, res) {
  return res.status(200).json({ user: req.user })
}

export async function updateUserProfile(req, res) {
  const allowedFields = ['name', 'disabilityType', 'userType', 'shopName']

  for (const field of allowedFields) {
    if (Object.prototype.hasOwnProperty.call(req.body, field)) {
      req.user[field] = req.body[field]
    }
  }

  await req.user.save()
  return res.status(200).json({
    message: 'Profile updated',
    user: req.user,
  })
}

