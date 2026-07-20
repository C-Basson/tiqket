const router = require('express').Router()
const { protect, authorize } = require('../middleware/auth')
const { uploadSingle } = require('../middleware/upload')
const ctrl = require('../controllers/requests.controller')

router.get('/',               protect,              ctrl.list)
router.post('/',              protect,              ctrl.create)
router.get('/:id',            protect,              ctrl.getOne)
router.patch('/:id',          protect, authorize(300), ctrl.update)
router.patch('/:id/status',   protect,              ctrl.changeStatus)
router.delete('/:id',         protect, authorize(100), ctrl.close)

router.get('/:id/comments',   protect,              ctrl.listComments)
router.post('/:id/comments',  protect,              ctrl.addComment)

router.get('/:id/attachments',                  protect,              ctrl.listAttachments)
router.post('/:id/attachments',                 protect, uploadSingle, ctrl.addAttachment)
router.get('/:id/attachments/:attachmentId',    protect,              ctrl.downloadAttachment)
router.delete('/:id/attachments/:attachmentId', protect,              ctrl.removeAttachment)

module.exports = router
