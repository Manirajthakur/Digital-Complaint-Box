function isAuthenticated(req, res, next) {
    if (req.session.user) {
        return next();
    }
    res.redirect('/auth/login');
}

function hasRole(roles) {
    return (req, res, next) => {
        if (req.session.user && roles.includes(req.session.user.role)) {
            return next();
        }
        res.status(403).render('error', { message: 'Access Denied: You do not have permission to view this page.' });
    };
}

module.exports = { isAuthenticated, hasRole };
